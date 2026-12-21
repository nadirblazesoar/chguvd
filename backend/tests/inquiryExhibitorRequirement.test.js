// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const Inquiry = require('../src/models/Inquiry');
const mongoose = require('mongoose');

async function runTests() {
  console.log('Running Inquiry schema validation tests...');

  // 1. Verify support inquiry (no exhibitorId) validates fine
  const supportInquiry = new Inquiry({
    senderName: 'Test Support',
    senderEmail: 'test@support.com',
    message: 'Support request',
    type: 'support'
  });
  
  try {
    await supportInquiry.validate();
    console.log('Test 1: Support inquiry without exhibitorId - Passed');
  } catch (err) {
    console.error('Validation error for support inquiry:', err.errors);
    assert.fail('Support inquiry should be valid without exhibitorId');
  }

  // 2. Verify exhibitor inquiry (no exhibitorId) fails validation
  const exhibitorInquiry = new Inquiry({
    senderName: 'Test Exhibitor',
    senderEmail: 'exhibitor@test.com',
    message: 'Exhibitor request',
    type: 'exhibitor-to-exhibitor'
  });

  try {
    await exhibitorInquiry.validate();
    assert.fail('Exhibitor inquiry should fail validation without exhibitorId');
  } catch (err) {
    assert(err.errors.exhibitorId, 'Validation error should be about exhibitorId');
    console.log('Test 2: Exhibitor inquiry without exhibitorId fails - Passed');
  }

  // 3. Verify exhibitor inquiry (with exhibitorId) validates fine
  const exhibitorInquiryValid = new Inquiry({
    senderName: 'Test Exhibitor',
    senderEmail: 'exhibitor@test.com',
    message: 'Exhibitor request',
    type: 'exhibitor-to-exhibitor',
    exhibitorId: new mongoose.Types.ObjectId()
  });

  try {
    await exhibitorInquiryValid.validate();
    console.log('Test 3: Exhibitor inquiry with exhibitorId - Passed');
  } catch (err) {
    console.error('Validation error for valid exhibitor inquiry:', err.errors);
    assert.fail('Exhibitor inquiry should be valid with exhibitorId');
  }

  console.log('All regression tests passed!');
}

runTests().catch(err => {
  console.error(err);
  process.exit(1);
});
