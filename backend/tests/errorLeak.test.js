// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const express = require('express');
const { errorSanitizer, errorHandler } = require('../src/middleware/errorHandler');

async function runTests() {
  console.log('Running errorLeak regression tests...');

  const app = express();
  app.use(express.json());
  app.use(errorSanitizer);

  // Suppress console.error during expected error logging tests
  let lastLoggedInternalError = null;
  const origConsoleError = console.error;
  console.error = (...args) => {
    lastLoggedInternalError = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
  };

  try {
    // Mock routes
    app.get('/test/caught-500', (req, res) => {
      res.status(500).json({
        message: 'Server Error: MongoServerError: failed to connect to cluster0-shard-00-00.mongodb.net',
        error: 'MongoServerError: connection timed out at TCPConnectWrap',
        stack: 'Error: at Query.exec (/app/node_modules/mongoose/...)'
      });
    });

    app.get('/test/uncaught-500', (req, res, next) => {
      next(new Error('Sensitive Mongoose CastError on internal collection schema at path _id: value "invalid_id"'));
    });

    app.get('/test/validation-400', (req, res) => {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Email address is required'
      });
    });

    app.get('/test/auth-401', (req, res) => {
      res.status(401).json({
        message: 'Not authorized, token failed'
      });
    });

    app.get('/test/forbidden-403', (req, res) => {
      res.status(403).json({
        success: false,
        message: 'Access denied: This booth does not belong to your expos'
      });
    });

    app.get('/test/not-found-404', (req, res) => {
      res.status(404).json({
        message: 'Booth not found'
      });
    });

    app.get('/test/conflict-409', (req, res) => {
      res.status(409).json({
        success: false,
        message: 'Booth is already assigned to another exhibitor'
      });
    });

    app.get('/test/success-200', (req, res) => {
      res.status(200).json({
        success: true,
        data: { message: 'All operational' }
      });
    });

    app.use(errorHandler);

    const server = app.listen(0);
    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // 1. Caught 500 response strips internal error and returns generic message
      {
        console.log('Test 1: Caught 500 response strips internal error and returns generic message');
        const res = await fetch(`${baseUrl}/test/caught-500`);
        const body = await res.json();

        assert.strictEqual(res.status, 500, 'Must preserve HTTP 500 status code');
        assert.strictEqual(body.success, false, 'Must indicate success: false');
        assert.strictEqual(body.message, 'Internal server error', 'Must return generic message');
        assert.strictEqual(body.error, undefined, 'Must NOT contain error property');
        assert.strictEqual(body.stack, undefined, 'Must NOT contain stack property');
        assert(!JSON.stringify(body).includes('MongoServerError'), 'Must NOT leak MongoServerError in body');
        assert(!JSON.stringify(body).includes('mongodb.net'), 'Must NOT leak cluster hostname in body');
        assert(
          lastLoggedInternalError && lastLoggedInternalError.includes('MongoServerError'),
          'Real error must be logged server-side'
        );
        console.log('PASS: Caught 500 response sanitized completely');
      }

      // 2. Uncaught 500 exception strips internal error and returns generic message
      {
        console.log('Test 2: Uncaught 500 exception strips internal error and returns generic message');
        const res = await fetch(`${baseUrl}/test/uncaught-500`);
        const body = await res.json();

        assert.strictEqual(res.status, 500, 'Must return HTTP 500');
        assert.strictEqual(body.success, false, 'Must indicate success: false');
        assert.strictEqual(body.message, 'Internal server error', 'Must return generic message');
        assert(!JSON.stringify(body).includes('CastError'), 'Must NOT leak CastError in response');
        assert(!JSON.stringify(body).includes('schema'), 'Must NOT leak schema details in response');
        console.log('PASS: Uncaught 500 exception sanitized completely');
      }

      // 3. 400 Bad Request messages remain intact
      {
        console.log('Test 3: 400 Bad Request messages remain intact');
        const res = await fetch(`${baseUrl}/test/validation-400`);
        const body = await res.json();

        assert.strictEqual(res.status, 400, 'Must preserve HTTP 400');
        assert.strictEqual(body.message, 'Validation failed: Email address is required', '400 message must not be altered');
        console.log('PASS: 400 validation message preserved');
      }

      // 4. 401 Unauthorized messages remain intact
      {
        console.log('Test 4: 401 Unauthorized messages remain intact');
        const res = await fetch(`${baseUrl}/test/auth-401`);
        const body = await res.json();

        assert.strictEqual(res.status, 401, 'Must preserve HTTP 401');
        assert.strictEqual(body.message, 'Not authorized, token failed', '401 message must not be altered');
        console.log('PASS: 401 unauthorized message preserved');
      }

      // 5. 403 Forbidden messages remain intact
      {
        console.log('Test 5: 403 Forbidden messages remain intact');
        const res = await fetch(`${baseUrl}/test/forbidden-403`);
        const body = await res.json();

        assert.strictEqual(res.status, 403, 'Must preserve HTTP 403');
        assert.strictEqual(body.message, 'Access denied: This booth does not belong to your expos');
        console.log('PASS: 403 forbidden message preserved');
      }

      // 6. 404 Not Found messages remain intact
      {
        console.log('Test 6: 404 Not Found messages remain intact');
        const res = await fetch(`${baseUrl}/test/not-found-404`);
        const body = await res.json();

        assert.strictEqual(res.status, 404, 'Must preserve HTTP 404');
        assert.strictEqual(body.message, 'Booth not found');
        console.log('PASS: 404 not found message preserved');
      }

      // 7. 409 Conflict messages remain intact
      {
        console.log('Test 7: 409 Conflict messages remain intact');
        const res = await fetch(`${baseUrl}/test/conflict-409`);
        const body = await res.json();

        assert.strictEqual(res.status, 409, 'Must preserve HTTP 409');
        assert.strictEqual(body.message, 'Booth is already assigned to another exhibitor');
        console.log('PASS: 409 conflict message preserved');
      }

      // 8. 200 OK success responses remain intact
      {
        console.log('Test 8: 200 OK success responses remain intact');
        const res = await fetch(`${baseUrl}/test/success-200`);
        const body = await res.json();

        assert.strictEqual(res.status, 200, 'Must preserve HTTP 200');
        assert.strictEqual(body.success, true);
        assert.strictEqual(body.data.message, 'All operational');
        console.log('PASS: 200 success response preserved');
      }

      console.log('\nALL ERROR LEAK REGRESSION TESTS PASSED SUCCESSFULLY!');
    } finally {
      server.close();
    }
  } finally {
    console.error = origConsoleError;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
