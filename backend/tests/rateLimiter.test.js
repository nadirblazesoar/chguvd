const assert = require('assert');
const express = require('express');
const { authLimiter, apiLimiter } = require('../src/middleware/rateLimiter');

async function runTests() {
  console.log('Running rateLimiter regression tests...');

  // 1. Verify authLimiter configuration and 429 response on threshold exceeded
  {
    console.log('Test 1: authLimiter throttles after reaching limit with 429 and clear message');
    const app = express();
    app.use(express.json());
    app.post('/api/auth/login', authLimiter, (req, res) => {
      res.status(200).json({ success: true, message: 'Logged in' });
    });

    const server = app.listen(0);
    const port = server.address().port;
    const url = `http://127.0.0.1:${port}/api/auth/login`;

    try {
      let lastRes = null;
      let lastBody = null;

      // Send 20 requests (within limit of 20)
      for (let i = 0; i < 20; i++) {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'test@example.com', password: 'pass' })
        });
        assert.strictEqual(res.status, 200, `Request ${i + 1} should be 200 OK`);
      }

      // 21st request must be throttled with HTTP 429
      lastRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test@example.com', password: 'pass' })
      });
      lastBody = await lastRes.json();

      assert.strictEqual(lastRes.status, 429, '21st request must return HTTP 429 Too Many Requests');
      assert.strictEqual(lastBody.success, false, 'Response body must have success: false');
      assert(
        lastBody.message && lastBody.message.includes('Too many authentication attempts'),
        'Response message must clearly indicate authentication rate limiting: ' + lastBody.message
      );
      assert(lastRes.headers.get('ratelimit-limit'), 'Standard RateLimit-Limit header must be present');
      console.log('PASS: authLimiter correctly throttled 21st request with 429');
    } finally {
      server.close();
    }
  }

  // 2. Verify apiLimiter configuration
  {
    console.log('Test 2: apiLimiter configuration properties');
    assert.strictEqual(typeof apiLimiter, 'function', 'apiLimiter must be an express middleware function');
    assert.strictEqual(typeof authLimiter, 'function', 'authLimiter must be an express middleware function');
    console.log('PASS: Limiters are properly instantiated middleware functions');
  }

  // 3. Health check and static routes are not rate-limited
  {
    console.log('Test 3: Health check and static routes remain unaffected by API rate limiter');
    const app = express();
    
    // Simulate server.js setup
    app.use('/uploads', (req, res) => res.status(200).send('fake-image-data'));
    app.use('/api', apiLimiter);
    app.get('/', (req, res) => res.status(200).send('operational'));

    const server = app.listen(0);
    const port = server.address().port;

    try {
      // Test root health check
      const healthRes = await fetch(`http://127.0.0.1:${port}/`);
      assert.strictEqual(healthRes.status, 200);
      assert.strictEqual(await healthRes.text(), 'operational');
      assert.strictEqual(healthRes.headers.get('ratelimit-limit'), null, 'Health check should not have RateLimit headers');

      // Test static route
      const staticRes = await fetch(`http://127.0.0.1:${port}/uploads`);
      assert.strictEqual(staticRes.status, 200);
      assert.strictEqual(staticRes.headers.get('ratelimit-limit'), null, 'Static uploads should not have RateLimit headers');

      console.log('PASS: Health check and static routes remain unthrottled');
    } finally {
      server.close();
    }
  }

  console.log('\nAll rateLimiter regression tests passed successfully!');
}

runTests().catch((err) => {
  console.error('Rate limiter test failed:', err);
  process.exit(1);
});
