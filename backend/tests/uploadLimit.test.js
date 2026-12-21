// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const express = require('express');
const fs = require('fs');
const path = require('path');
const upload = require('../src/middleware/uploadMiddleware');

async function runTests() {
  console.log('Running upload limit regression tests...');

  // 1. Verify configured limit is the new value within 5-10MB
  {
    console.log('Test 1: upload.limits.fileSize is configured to 10MB (within 5-10MB range)');
    assert(upload.limits, 'upload middleware must define limits');
    assert.strictEqual(
      upload.limits.fileSize,
      10 * 1024 * 1024,
      'upload.limits.fileSize must be 10MB (10485760 bytes)'
    );
    assert(
      upload.limits.fileSize >= 5 * 1024 * 1024 && upload.limits.fileSize <= 10 * 1024 * 1024,
      'upload limit must be within the 5-10MB audit recommended range'
    );
    assert(
      upload.limits.fileSize < 50 * 1024 * 1024,
      'upload limit must be reduced from the original 50MB limit'
    );
    console.log('PASS: Configured limit verified at 10MB (10,485,760 bytes)');
  }

  // 2. Verify oversize file (> 10MB) is rejected by multer with LIMIT_FILE_SIZE
  {
    console.log('Test 2: Oversize file (> 10MB) is rejected with LIMIT_FILE_SIZE');
    const app = express();
    let capturedError = null;

    app.post(
      '/test-upload',
      upload.single('file'),
      (req, res) => {
        res.status(200).json({ success: true, file: req.file });
      },
      (err, req, res, next) => {
        capturedError = err;
        res.status(400).json({
          success: false,
          code: err.code,
          message: err.message
        });
      }
    );

    const server = app.listen(0);
    const port = server.address().port;

    try {
      // 11MB buffer exceeds the 10MB limit
      const oversizeBuffer = Buffer.alloc(11 * 1024 * 1024, 0x20);
      const form = new FormData();
      form.append(
        'file',
        new Blob([oversizeBuffer], { type: 'application/pdf' }),
        'oversize-doc.pdf'
      );

      const res = await fetch(`http://127.0.0.1:${port}/test-upload`, {
        method: 'POST',
        body: form
      });

      const body = await res.json();

      assert.strictEqual(res.status, 400, 'Oversize upload must be rejected with HTTP 400');
      assert.strictEqual(body.success, false, 'Response body must indicate failure');
      assert.strictEqual(body.code, 'LIMIT_FILE_SIZE', 'Error code must be LIMIT_FILE_SIZE');
      assert.strictEqual(body.message, 'File too large', 'Error message must state File too large');
      assert(capturedError, 'Multer error must be captured');
      assert.strictEqual(capturedError.code, 'LIMIT_FILE_SIZE');
      console.log('PASS: Oversize file rejected with LIMIT_FILE_SIZE');
    } finally {
      server.close();
    }
  }

  // 3. Verify valid file within the 10MB limit is accepted
  {
    console.log('Test 3: Valid file within limit is accepted');
    let uploadedFilePath = null;
    const app = express();

    app.post(
      '/test-upload-valid',
      upload.single('file'),
      (req, res) => {
        if (req.file) {
          uploadedFilePath = req.file.path;
        }
        res.status(200).json({ success: true, file: req.file });
      },
      (err, req, res, next) => {
        res.status(400).json({ success: false, error: err.message });
      }
    );

    const server = app.listen(0);
    const port = server.address().port;

    try {
      // 500KB buffer (well within 10MB)
      const validBuffer = Buffer.alloc(500 * 1024, 0x20);
      const form = new FormData();
      form.append(
        'file',
        new Blob([validBuffer], { type: 'application/pdf' }),
        'legitimate-doc.pdf'
      );

      const res = await fetch(`http://127.0.0.1:${port}/test-upload-valid`, {
        method: 'POST',
        body: form
      });

      const body = await res.json();
      assert.strictEqual(res.status, 200, 'File within limit must return HTTP 200');
      assert.strictEqual(body.success, true, 'Response body must indicate success');
      assert(body.file, 'File metadata must be returned');
      assert.strictEqual(body.file.size, 500 * 1024, 'Uploaded file size must match');
      console.log('PASS: Valid file within limit accepted');
    } finally {
      server.close();
      // Clean up the created test file from uploads directory
      if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
        try {
          fs.unlinkSync(uploadedFilePath);
        } catch (e) {
          // ignore cleanup error
        }
      }
    }
  }

  console.log('ALL UPLOAD LIMIT REGRESSION TESTS PASSED!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
