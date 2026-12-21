// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const testsDir = path.resolve(__dirname, '../tests');
const files = fs.readdirSync(testsDir).filter(f => f.endsWith('.test.js')).sort();

console.log(`Discovered ${files.length} test suites.`);
let passed = 0;
let failed = 0;

for (const file of files) {
  const filePath = path.join(testsDir, file);
  process.stdout.write(`RUNS ${file}... `);
  const result = spawnSync(process.execPath, [filePath], {
    cwd: path.resolve(__dirname, '..'),
    env: process.env,
    encoding: 'utf-8'
  });

  if (result.status === 0) {
    passed++;
    console.log(`PASSED`);
  } else {
    failed++;
    console.log(`FAILED (exit code ${result.status})`);
    if (result.stdout) console.log(result.stdout);
    if (result.stderr) console.error(result.stderr);
  }
}

console.log(`\nTest Suites: ${passed} passed, ${failed} failed, ${files.length} total`);
if (failed > 0) {
  process.exit(1);
}
