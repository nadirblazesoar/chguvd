// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const express = require('express');
const aboutRoutes = require('../src/routes/aboutRoutes');

async function runTests() {
  console.log('Running GET /api/about route regression tests...');

  const app = express();
  app.use(express.json());
  app.use('/api/about', aboutRoutes);

  const server = app.listen(0);
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/api/about`;

  try {
    console.log('Test 1: GET /api/about returns HTTP 200 without authentication');
    const res = await fetch(url);
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);

    const json = await res.json();
    assert.strictEqual(json.success, true, 'Response must have success: true');
    assert(json.data, 'Response must include data object');

    console.log('Test 2: Response contains expected author, project, and metadata fields');
    assert.strictEqual(json.data.author, 'Muhammad Shees', 'author field must be "Muhammad Shees"');
    assert.strictEqual(
      json.data.project,
      'EventSphere \u2014 Expo & Trade Show Management System',
      'project field mismatch'
    );
    assert.strictEqual(
      json.data.copyright,
      '\u00A9 2026 Muhammad Shees. All Rights Reserved.',
      'copyright field mismatch'
    );
    assert.strictEqual(
      json.data.description,
      'Expo and trade-show management platform: floor-plan booth inventory, atomic exhibitor booth claims with an organizer approval queue, attendee schedules and exhibitor discovery.',
      'description field mismatch'
    );
    assert.deepStrictEqual(
      json.data.stack,
      ['React', 'Node.js', 'Express', 'MongoDB'],
      'stack array mismatch'
    );

    console.log('PASS: GET /api/about verified successfully');
    console.log('\nALL ABOUT ROUTE REGRESSION TESTS PASSED!');
  } finally {
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
