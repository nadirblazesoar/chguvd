// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const crypto = require('crypto');
const User = require('../src/models/User');
const { forgotPassword, resetPassword } = require('../src/controllers/authController');

async function runTests() {
  console.log('Running forgotPasswordPrivacy regression tests...');

  const origFindOne = User.findOne;
  const origConsoleLog = console.log;
  const origConsoleError = console.error;

  const capturedLogs = [];
  console.log = (...args) => {
    capturedLogs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
  };
  console.error = (...args) => {
    capturedLogs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
  };

  try {
    // 1. Missing email returns HTTP 400
    {
      origConsoleLog('Test 1: Missing email returns HTTP 400');
      const req = { body: {} };
      let resStatus = null;
      let resData = null;
      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { resData = data; return res; }
      };

      await forgotPassword(req, res);

      assert.strictEqual(resStatus, 400, 'Must return HTTP 400 when email is missing');
      assert.strictEqual(resData?.success, false);
      assert.strictEqual(resData?.message, 'Email is required');
      origConsoleLog('PASS: Missing email correctly rejected with 400');
    }

    // 2. Non-existent email returns generic success message with HTTP 200
    let nonExistingResponse = null;
    {
      origConsoleLog('Test 2: Non-existent email returns generic 200 message without user enumeration');
      User.findOne = async () => null;

      const req = { body: { email: 'nonexistent@example.com' } };
      let resStatus = null;
      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { nonExistingResponse = data; return res; }
      };

      await forgotPassword(req, res);

      assert.strictEqual(resStatus, 200, 'Must return HTTP 200 even for non-existent email');
      assert.strictEqual(nonExistingResponse?.success, true);
      assert.strictEqual(
        nonExistingResponse?.message,
        'If an account exists for this email, a reset link has been sent'
      );
      origConsoleLog('PASS: Non-existent email returns generic 200 success message');
    }

    // 3. Existing email returns identical generic success message with HTTP 200
    let existingResponse = null;
    let savedUser = null;
    {
      origConsoleLog('Test 3: Existing email returns identical generic 200 message and generates token');
      const mockUser = {
        _id: 'user_123',
        email: 'registered@example.com',
        resetPasswordToken: null,
        resetPasswordExpire: null,
        save: async function() {
          savedUser = this;
          return this;
        }
      };
      User.findOne = async ({ email }) => {
        if (email === 'registered@example.com') return mockUser;
        return null;
      };

      const req = { body: { email: 'registered@example.com' } };
      let resStatus = null;
      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { existingResponse = data; return res; }
      };

      await forgotPassword(req, res);

      assert.strictEqual(resStatus, 200, 'Must return HTTP 200 for existing email');
      assert.strictEqual(existingResponse?.success, true);
      assert.strictEqual(
        existingResponse?.message,
        'If an account exists for this email, a reset link has been sent'
      );
      assert(savedUser, 'User document must have been saved');
      assert(savedUser.resetPasswordToken, 'Reset password token hash must be set on user');
      assert(savedUser.resetPasswordExpire > Date.now(), 'Token expiry must be set in the future');
      origConsoleLog('PASS: Existing email returns generic 200 success and sets reset token');
    }

    // 4. Existing vs Non-existing responses are strictly identical (no user enumeration leak)
    {
      origConsoleLog('Test 4: Response shape and content are completely identical between existing and non-existing email');
      assert.deepStrictEqual(
        existingResponse,
        nonExistingResponse,
        'Responses for existing and non-existing email must be strictly identical'
      );
      origConsoleLog('PASS: Response payload does not leak user existence');
    }

    // 5. Verify no reset token or reset URL was printed to the console/logs
    {
      origConsoleLog('Test 5: Console logs do not contain reset token or reset URL');
      const allLogs = capturedLogs.join('\n');
      
      // Token or URL patterns that should NEVER be logged
      assert(
        !allLogs.includes('/reset-password/'),
        'Console logs must NOT contain any reset password URL'
      );
      if (savedUser && savedUser.resetPasswordToken) {
        assert(
          !allLogs.includes(savedUser.resetPasswordToken),
          'Console logs must NOT contain the token hash'
        );
      }
      assert(
        !allLogs.includes('Reset link:'),
        'Console logs must NOT contain "Reset link:" label'
      );
      origConsoleLog('PASS: No reset token or reset URL logged during password reset flow');
    }

    // 6. Reset password endpoint functionality remains intact
    {
      origConsoleLog('Test 6: resetPassword validation and invalid token rejection intact');
      // Short password rejected
      let shortPassStatus = null;
      let shortPassBody = null;
      const res1 = {
        status: (code) => { shortPassStatus = code; return res1; },
        json: (data) => { shortPassBody = data; return res1; }
      };
      await resetPassword({ params: { token: 'sometoken' }, body: { password: '123' } }, res1);
      assert.strictEqual(shortPassStatus, 400);
      assert(shortPassBody.message.includes('at least 6 characters'));

      // Non-matching or expired token rejected with 400
      User.findOne = async () => null;
      let invalidTokenStatus = null;
      let invalidTokenBody = null;
      const res2 = {
        status: (code) => { invalidTokenStatus = code; return res2; },
        json: (data) => { invalidTokenBody = data; return res2; }
      };
      await resetPassword({ params: { token: 'invalid_token' }, body: { password: 'newValidPassword123' } }, res2);
      assert.strictEqual(invalidTokenStatus, 400);
      assert(invalidTokenBody.message.includes('Invalid or expired reset token'));
      origConsoleLog('PASS: resetPassword endpoint verification and safeguards intact');
    }

    origConsoleLog('\nALL FORGOT PASSWORD PRIVACY REGRESSION TESTS PASSED!');
  } finally {
    User.findOne = origFindOne;
    console.log = origConsoleLog;
    console.error = origConsoleError;
  }
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
