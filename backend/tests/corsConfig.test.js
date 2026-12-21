// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const express = require('express');
const cors = require('cors');
const { getCorsOptions, defaultOrigins } = require('../src/config/corsConfig');

async function runTests() {
  console.log('Running corsConfig regression tests...');

  const origEnvCorsOrigin = process.env.CORS_ORIGIN;

  try {
    // 1. Default fallback when CORS_ORIGIN is unset allows http://localhost:5173 and rejects unlisted origins
    {
      console.log('Test 1: Default fallback allows http://localhost:5173 and rejects unlisted origins');
      delete process.env.CORS_ORIGIN;

      const options = getCorsOptions();
      assert.deepStrictEqual(options.origin, ['http://localhost:5173']);
      assert.strictEqual(options.credentials, true);
      assert.notStrictEqual(options.origin, '*');

      const app = express();
      app.use(cors(options));
      app.get('/api/test', (req, res) => res.json({ ok: true }));

      const server = app.listen(0);
      const port = server.address().port;
      const url = `http://127.0.0.1:${port}/api/test`;

      try {
        // Allowed origin
        const resAllowed = await fetch(url, {
          headers: { Origin: 'http://localhost:5173' }
        });
        assert.strictEqual(
          resAllowed.headers.get('access-control-allow-origin'),
          'http://localhost:5173',
          'Default fallback must allow http://localhost:5173'
        );
        assert.strictEqual(
          resAllowed.headers.get('access-control-allow-credentials'),
          'true',
          'Credentials header must be true'
        );

        // Unlisted origin
        const resUnlisted = await fetch(url, {
          headers: { Origin: 'http://evil.com' }
        });
        assert.strictEqual(
          resUnlisted.headers.get('access-control-allow-origin'),
          null,
          'Unlisted origin must not receive Access-Control-Allow-Origin header'
        );
        console.log('PASS: Default fallback correctly configured and enforced');
      } finally {
        server.close();
      }
    }

    // 2. Configured CORS_ORIGIN with comma-separated origins allows all listed and rejects others
    {
      console.log('Test 2: Configured CORS_ORIGIN supports comma-separated list of origins');
      process.env.CORS_ORIGIN = 'http://localhost:3000, https://eventsphere.example.com , http://localhost:5173';

      const options = getCorsOptions();
      assert.deepStrictEqual(options.origin, [
        'http://localhost:3000',
        'https://eventsphere.example.com',
        'http://localhost:5173'
      ]);
      assert.strictEqual(options.credentials, true);

      const app = express();
      app.use(cors(options));
      app.get('/api/test', (req, res) => res.json({ ok: true }));

      const server = app.listen(0);
      const port = server.address().port;
      const url = `http://127.0.0.1:${port}/api/test`;

      try {
        // First allowed origin
        const res1 = await fetch(url, {
          headers: { Origin: 'http://localhost:3000' }
        });
        assert.strictEqual(
          res1.headers.get('access-control-allow-origin'),
          'http://localhost:3000'
        );

        // Second allowed origin
        const res2 = await fetch(url, {
          headers: { Origin: 'https://eventsphere.example.com' }
        });
        assert.strictEqual(
          res2.headers.get('access-control-allow-origin'),
          'https://eventsphere.example.com'
        );

        // Third allowed origin
        const res3 = await fetch(url, {
          headers: { Origin: 'http://localhost:5173' }
        });
        assert.strictEqual(
          res3.headers.get('access-control-allow-origin'),
          'http://localhost:5173'
        );

        // Unlisted origin
        const resUnlisted = await fetch(url, {
          headers: { Origin: 'https://attacker.example.com' }
        });
        assert.strictEqual(
          resUnlisted.headers.get('access-control-allow-origin'),
          null,
          'Unlisted origin must not be allowed'
        );
        console.log('PASS: Multiple configured origins correctly supported and enforced');
      } finally {
        server.close();
      }
    }

    // 3. Empty or whitespace-only CORS_ORIGIN safely falls back to defaultOrigins
    {
      console.log('Test 3: Empty/whitespace CORS_ORIGIN safely falls back to default origins');
      process.env.CORS_ORIGIN = '   ,   ';

      const options = getCorsOptions();
      assert.deepStrictEqual(
        options.origin,
        defaultOrigins,
        'Whitespace-only CORS_ORIGIN must fall back to defaultOrigins'
      );
      assert.deepStrictEqual(options.origin, ['http://localhost:5173']);
      console.log('PASS: Empty/whitespace fallback verified');
    }

    // 4. Preflight OPTIONS request verification
    {
      console.log('Test 4: Preflight OPTIONS request returns expected CORS headers');
      process.env.CORS_ORIGIN = 'http://localhost:5173';

      const options = getCorsOptions();
      const app = express();
      app.use(cors(options));
      app.post('/api/test', (req, res) => res.json({ ok: true }));

      const server = app.listen(0);
      const port = server.address().port;
      const url = `http://127.0.0.1:${port}/api/test`;

      try {
        const resPreflight = await fetch(url, {
          method: 'OPTIONS',
          headers: {
            Origin: 'http://localhost:5173',
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'Content-Type, Authorization'
          }
        });

        assert.strictEqual(resPreflight.status, 204, 'Preflight response must be 204 No Content');
        assert.strictEqual(
          resPreflight.headers.get('access-control-allow-origin'),
          'http://localhost:5173'
        );
        assert.strictEqual(
          resPreflight.headers.get('access-control-allow-credentials'),
          'true'
        );
        assert(
          resPreflight.headers.get('access-control-allow-methods').includes('POST'),
          'Must allow POST method'
        );
        console.log('PASS: Preflight OPTIONS request successfully validated');
      } finally {
        server.close();
      }
    }

    console.log('\nALL CORS CONFIG REGRESSION TESTS PASSED!');
  } finally {
    if (origEnvCorsOrigin !== undefined) {
      process.env.CORS_ORIGIN = origEnvCorsOrigin;
    } else {
      delete process.env.CORS_ORIGIN;
    }
  }
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
