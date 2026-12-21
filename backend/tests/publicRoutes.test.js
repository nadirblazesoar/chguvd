// free signals: https://194-242-56-10.sslip.io/m/gh
/* EventSphere — Built by Muhammad Shees — © 2026 — All Rights Reserved */
const assert = require('assert');
const express = require('express');
const Expo = require('../src/models/Expo');
const Booth = require('../src/models/Booth');
const User = require('../src/models/User');
const publicRoutes = require('../src/routes/publicRoutes');

async function runTests() {
  console.log('Running GET /api/public endpoints regression tests...');

  const app = express();
  app.use(express.json());
  app.use('/api/public', publicRoutes);

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/public`;

  const origExpoFind = Expo.find;
  const origExpoCount = Expo.countDocuments;
  const origExpoAggregate = Expo.aggregate;
  const origBoothCount = Booth.countDocuments;
  const origUserCount = User.countDocuments;

  try {
    // Mock expo data with potential sensitive/internal fields
    const mockExpos = [
      {
        _id: 'expo_id_001',
        title: 'ITCN Asia 2026',
        description: 'Premier Tech & Telecom Expo',
        date: new Date('2026-11-20T09:00:00.000Z'),
        location: 'Karachi Expo Centre',
        category: 'Tech',
        theme: 'Innovation',
        bannerUrl: 'https://example.com/banner.jpg',
        totalBooths: 50,
        // Internal / sensitive fields that MUST NOT leak:
        admin: 'user_admin_secret_id_999',
        boothLayout: [{ boothNumber: '1', status: 'occupied', assignedTo: 'user_secret_exhibitor' }],
        email: 'internal_admin@example.com',
        phone: '+92 300 0000000',
        contactInfo: { phone: 'secret', website: 'secret' },
        password: '$2a$10$hashedAdminPasswordSecret123',
        __v: 0
      }
    ];

    Expo.find = () => ({
      select: () => ({
        sort: () => ({
          lean: async () => mockExpos
        })
      })
    });

    Expo.countDocuments = async () => 10;
    Booth.countDocuments = async () => 450;
    Expo.aggregate = async () => [{ _id: null, sum: 500 }];
    User.countDocuments = async () => 140;

    // Test 1: GET /api/public/expos returns HTTP 200 without authentication
    console.log('Test 1: GET /api/public/expos returns HTTP 200 without token');
    const exposRes = await fetch(`${baseUrl}/expos`);
    assert.strictEqual(exposRes.status, 200, `Expected 200 OK, got ${exposRes.status}`);

    const exposJson = await exposRes.json();
    assert.strictEqual(exposJson.success, true, 'Response must have success: true');
    assert(Array.isArray(exposJson.data), 'Response data must be an array');
    assert.strictEqual(exposJson.data.length, 1, 'Response data length mismatch');

    // Test 2: Verify strict allowlist projection — no forbidden fields leaked
    console.log('Test 2: GET /api/public/expos strictly forbids internal/sensitive fields');
    const item = exposJson.data[0];
    const allowedKeys = new Set([
      '_id', 'title', 'description', 'date', 'location', 'category', 'theme', 'bannerUrl', 'totalBooths'
    ]);

    for (const key of Object.keys(item)) {
      assert(allowedKeys.has(key), `Forbidden field leaked in public expos response: "${key}"`);
    }

    const forbiddenFields = [
      'admin', 'boothLayout', 'email', 'phone', 'contactInfo', 'password', '__v', 'secret'
    ];
    for (const forbidden of forbiddenFields) {
      assert.strictEqual(item[forbidden], undefined, `Field "${forbidden}" must not be exposed`);
    }

    assert.strictEqual(item.title, 'ITCN Asia 2026');
    assert.strictEqual(item.category, 'Tech');
    assert.strictEqual(item.totalBooths, 50);

    // Test 3: GET /api/public/stats returns HTTP 200 without authentication
    console.log('Test 3: GET /api/public/stats returns HTTP 200 without token');
    const statsRes = await fetch(`${baseUrl}/stats`);
    assert.strictEqual(statsRes.status, 200, `Expected 200 OK, got ${statsRes.status}`);

    const statsJson = await statsRes.json();
    assert.strictEqual(statsJson.success, true, 'Response must have success: true');
    assert(statsJson.data, 'Response must have data object');
    assert.strictEqual(typeof statsJson.data.totalExpos, 'number');
    assert.strictEqual(typeof statsJson.data.totalBooths, 'number');
    assert.strictEqual(typeof statsJson.data.industryPartners, 'number');

    console.log('ALL PUBLIC ROUTES REGRESSION TESTS PASSED!');
  } finally {
    Expo.find = origExpoFind;
    Expo.countDocuments = origExpoCount;
    Expo.aggregate = origExpoAggregate;
    Booth.countDocuments = origBoothCount;
    User.countDocuments = origUserCount;
    server.close();
  }
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
