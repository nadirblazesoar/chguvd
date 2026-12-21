const assert = require('assert');
const fs = require('fs');
const path = require('path');
const router = require('../src/routes/documentRoutes');
const { downloadDocumentByFilename } = require('../src/controllers/documentController');
const Document = require('../src/models/Document');
const upload = require('../src/middleware/uploadMiddleware');

async function runTests() {
  console.log('Running uploadsPrivate regression tests...');

  // 1. Static mount checks on server.js
  {
    console.log('Test 1: Verify server.js public image static mount is unchanged and private folder is NOT mounted as static');
    const serverCode = fs.readFileSync(path.resolve('src/server.js'), 'utf8');

    // Public image mount
    assert(
      serverCode.includes("app.use('/uploads', express.static"),
      "Public static mount for '/uploads' must remain unchanged"
    );

    // Private folder must NOT be mounted as static
    assert(
      !serverCode.includes("express.static(path.join(__dirname, '../uploads-private"),
      "uploads-private must NOT be mounted as static in server.js"
    );
    assert(
      !serverCode.includes("app.use('/uploads-private'"),
      "uploads-private route must NOT be exposed as public static route"
    );
    console.log('PASS: Public static mount intact, private uploads not exposed as static');
  }

  // 2. Upload destination isolation (display images public vs sensitive documents private)
  {
    console.log('Test 2: Verify uploadMiddleware routes logos to uploads/ and documents to uploads-private/documents/');
    // Verify storage destination logic
    const storage = upload.storage;
    assert(storage && storage.getDestination, 'Upload middleware must have disk storage destination handler');

    // Test logo upload destination
    let logoDest = null;
    storage.getDestination({ baseUrl: '/api/auth' }, { fieldname: 'logo' }, (err, dest) => {
      assert.ifError(err);
      logoDest = dest;
    });
    assert.strictEqual(logoDest, 'uploads/', 'Display logos must be stored in public uploads/');

    // Test sensitive document upload destination
    let docDest = null;
    storage.getDestination({ baseUrl: '/api/documents' }, { fieldname: 'file' }, (err, dest) => {
      assert.ifError(err);
      docDest = dest;
    });
    assert.strictEqual(docDest, 'uploads-private/documents/', 'Sensitive documents must be stored in private folder');
    console.log('PASS: Multer destination correctly separates public images and private documents');
  }

  // 3. Download route requires auth (401 unauthenticated at guard level)
  {
    console.log('Test 3: Download route GET /api/documents/file/:filename requires auth (401 unauthenticated)');
    const fileRoute = router.stack.find(
      (layer) => layer.route && layer.route.path === '/file/:filename' && layer.route.methods.get
    );
    assert(fileRoute, 'Route GET /file/:filename must be registered in documentRoutes');

    // Verify protect middleware is the first handler in the stack
    const authGuard = fileRoute.route.stack[0].handle;
    assert.strictEqual(typeof authGuard, 'function', 'First stack layer must be auth guard');

    // Test unauthenticated request through protect middleware
    let resStatus = null;
    let resData = null;
    const req = { headers: {} };
    const res = {
      status: (code) => { resStatus = code; return res; },
      json: (data) => { resData = data; return res; }
    };

    await authGuard(req, res, () => {});
    assert.strictEqual(resStatus, 401, 'Unauthenticated request to download route must return 401');
    assert(resData.message && resData.message.includes('Not authorized'), 'Must return not authorized message');
    console.log('PASS: Unauthenticated request rejected with HTTP 401');
  }

  const origDocumentFindOne = Document.findOne;

  try {
    // 4. Non-owner exhibitor gets 403 Forbidden
    {
      console.log('Test 4: Non-owner exhibitor receives 403 Forbidden on document download');
      Document.findOne = async (query) => {
        assert.strictEqual(query.fileName, 'secret_compliance.pdf');
        return {
          _id: 'doc_123',
          fileName: 'secret_compliance.pdf',
          filePath: 'uploads-private/documents/secret_compliance.pdf',
          userId: 'owner_user_111'
        };
      };

      let resStatus = null;
      let resData = null;
      let downloadCalled = false;

      const req = {
        params: { filename: 'secret_compliance.pdf' },
        user: { id: 'intruder_user_222', role: 'exhibitor' }
      };

      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { resData = data; return res; },
        download: () => { downloadCalled = true; }
      };

      await downloadDocumentByFilename(req, res);

      assert.strictEqual(resStatus, 403, 'Non-owner exhibitor must be rejected with 403');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(resData.message, 'Not authorized');
      assert.strictEqual(downloadCalled, false, 'File must not be sent to unauthorized user');
      console.log('PASS: Non-owner exhibitor correctly rejected with 403');
    }

    // 5. Owning exhibitor and admin pass the ownership check
    {
      console.log('Test 5: Owning exhibitor passes ownership check');
      Document.findOne = async () => ({
        _id: 'doc_123',
        fileName: 'secret_compliance.pdf',
        filePath: 'uploads-private/documents/secret_compliance.pdf',
        userId: 'owner_user_111'
      });

      let resStatus = null;
      let resData = null;
      let downloadedFile = null;

      const reqOwner = {
        params: { filename: 'secret_compliance.pdf' },
        user: { id: 'owner_user_111', role: 'exhibitor' }
      };

      const resOwner = {
        status: (code) => { resStatus = code; return resOwner; },
        json: (data) => { resData = data; return resOwner; },
        download: (filePath, name) => { downloadedFile = { filePath, name }; }
      };

      await downloadDocumentByFilename(reqOwner, resOwner);

      // Note: If physical file doesn't exist on disk in test, 404 File not found on server is returned AFTER passing 403 check
      assert.notStrictEqual(resStatus, 403, 'Owning exhibitor must NOT receive 403 Forbidden');
      console.log('PASS: Owning exhibitor passed authorization check');

      console.log('Test 6: Admin user passes ownership check');
      resStatus = null;
      resData = null;
      downloadedFile = null;

      const reqAdmin = {
        params: { filename: 'secret_compliance.pdf' },
        user: { id: 'admin_reviewer_999', role: 'admin' }
      };

      const resAdmin = {
        status: (code) => { resStatus = code; return resAdmin; },
        json: (data) => { resData = data; return resAdmin; },
        download: (filePath, name) => { downloadedFile = { filePath, name }; }
      };

      await downloadDocumentByFilename(reqAdmin, resAdmin);

      assert.notStrictEqual(resStatus, 403, 'Admin user must NOT receive 403 Forbidden');
      console.log('PASS: Admin user passed authorization check');
    }

    // 6. Unknown filename returns 404
    {
      console.log('Test 7: Unknown filename returns HTTP 404');
      Document.findOne = async () => null;

      let resStatus = null;
      let resData = null;

      const req = {
        params: { filename: 'nonexistent.pdf' },
        user: { id: 'admin_reviewer_999', role: 'admin' }
      };

      const res = {
        status: (code) => { resStatus = code; return res; },
        json: (data) => { resData = data; return res; }
      };

      await downloadDocumentByFilename(req, res);

      assert.strictEqual(resStatus, 404, 'Unknown filename must return 404');
      assert.strictEqual(resData.success, false);
      assert.strictEqual(resData.message, 'Document not found');
      console.log('PASS: Unknown filename returns 404');
    }

    console.log('\nALL UPLOADS PRIVATE REGRESSION TESTS PASSED!');
  } finally {
    Document.findOne = origDocumentFindOne;
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
