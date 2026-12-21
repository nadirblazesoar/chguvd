// free signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const mongoose = require('mongoose');

// Mock mongoose connection so it never touches any database
let connectCalled = false;
mongoose.connect = async () => {
  connectCalled = true;
  return Promise.resolve();
};
mongoose.connection = {
  db: {
    collections: async () => []
  }
};

const clearDatabase = require('../src/config/clearDB');

async function testGuardBlocksProduction() {
  process.env.NODE_ENV = 'production';
  delete process.env.ALLOW_CLEAR_PRODUCTION_DB;

  let exitCode = null;
  let loggedError = '';
  const origExit = process.exit;
  const origErr = console.error;
  process.exit = (code) => { exitCode = code; };
  console.error = (msg, err) => { loggedError = `${msg} ${err || ''}`; };
  connectCalled = false;

  await clearDatabase();

  process.exit = origExit;
  console.error = origErr;

  assert.strictEqual(exitCode, 1, 'Must exit with code 1 in production');
  assert.strictEqual(connectCalled, false, 'Must NOT connect to MongoDB in production');
  assert(loggedError.includes('clearDB must not run in production mode'), 'Logged error must mention production guard: ' + loggedError);
  console.log('PASS: testGuardBlocksProduction');
}

async function testGuardAllowsWithExplicitOverride() {
  process.env.NODE_ENV = 'production';
  process.env.ALLOW_CLEAR_PRODUCTION_DB = 'true';

  let exitCode = null;
  const origExit = process.exit;
  const origErr = console.error;
  process.exit = (code) => { exitCode = code; };
  console.error = () => {};
  connectCalled = false;

  await clearDatabase();

  process.exit = origExit;
  console.error = origErr;

  assert.strictEqual(connectCalled, true, 'Should reach DB connect when override is set');
  console.log('PASS: testGuardAllowsWithExplicitOverride');
}

async function testGuardAllowsInNonProduction() {
  process.env.NODE_ENV = 'development';
  delete process.env.ALLOW_CLEAR_PRODUCTION_DB;

  let exitCode = null;
  const origExit = process.exit;
  const origErr = console.error;
  process.exit = (code) => { exitCode = code; };
  console.error = () => {};
  connectCalled = false;

  await clearDatabase();

  process.exit = origExit;
  console.error = origErr;

  assert.strictEqual(connectCalled, true, 'Should reach DB connect in development');
  console.log('PASS: testGuardAllowsInNonProduction');
}

(async () => {
  try {
    await testGuardBlocksProduction();
    await testGuardAllowsWithExplicitOverride();
    await testGuardAllowsInNonProduction();
    console.log('ALL CLEARDB GUARD TESTS PASSED!');
  } catch (err) {
    console.error('Test failure:', err);
    process.exit(1);
  }
})();
