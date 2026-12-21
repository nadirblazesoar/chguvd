// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
const assert = require('assert');
const Booth = require('../src/models/Booth');
const { searchExhibitors, escapeRegex } = require('../src/controllers/searchController');

async function runTests() {
  console.log('Running searchRedosGuard regression tests...');

  // 1. Direct unit tests for escapeRegex helper
  {
    console.log('Test 1: escapeRegex sanitizes all regex metacharacters properly');
    assert.strictEqual(escapeRegex('tech'), 'tech', 'Plain text should remain unchanged');
    assert.strictEqual(escapeRegex('.*'), '\\.\\*', 'Wildcard .* must be escaped');
    assert.strictEqual(escapeRegex('(a+)+'), '\\(a\\+\\)\\+', 'Nested repetition pattern must be escaped');
    assert.strictEqual(escapeRegex('C++'), 'C\\+\\+', 'Special char + must be escaped');
    assert.strictEqual(escapeRegex('[admin]'), '\\[admin\\]', 'Brackets [] must be escaped');
    assert.strictEqual(escapeRegex('^start$'), '\\^start\\$', 'Anchors ^ and $ must be escaped');
    assert.strictEqual(escapeRegex('foo|bar'), 'foo\\|bar', 'Pipe | must be escaped');
    assert.strictEqual(escapeRegex('hello?world'), 'hello\\?world', 'Question mark ? must be escaped');
    assert.strictEqual(escapeRegex('{1,3}'), '\\{1,3\\}', 'Braces {} must be escaped');
    assert.strictEqual(escapeRegex('a\\b'), 'a\\\\b', 'Backslash \\ must be escaped');
    console.log('PASS: escapeRegex correctly escapes all regex metacharacters');
  }

  // 2. Escaped regex pattern behaves as literal text, not as wildcard/repetition
  {
    console.log('Test 2: Escaped regex pattern matches literal characters only');
    const wildPattern = new RegExp(escapeRegex('.*'), 'i');
    assert.strictEqual(wildPattern.test('Literal .* Company'), true, 'Must match literal .* in string');
    assert.strictEqual(wildPattern.test('Random Company Name'), false, 'Must NOT act as wildcard .* to match random strings');

    const redosPattern = new RegExp(escapeRegex('(a+)+'), 'i');
    assert.strictEqual(redosPattern.test('Company (a+)+ Solutions'), true, 'Must match literal (a+)+');
    assert.strictEqual(redosPattern.test('aaaaaaaaaaaaaaaaaaaaaaaaaa!'), false, 'Must NOT match repeating a string');

    // Verify it doesn't hang or cause backtracking on adversarial inputs
    const start = Date.now();
    const evilPattern = new RegExp(escapeRegex('((((((((a*)*)*)*)*)*)*)*)!'), 'i');
    evilPattern.test('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa!');
    const elapsed = Date.now() - start;
    assert(elapsed < 50, `Evaluation must be instant (took ${elapsed}ms)`);
    console.log('PASS: Escaped regex matches literal text and prevents catastrophic backtracking');
  }

  // 3. Controller searchExhibitors builds safe query for plain text
  {
    console.log('Test 3: searchExhibitors normal search works case-insensitively');
    const origBoothFind = Booth.find;
    let findFilter = null;

    try {
      Booth.find = (filter) => {
        findFilter = filter;
        return {
          populate: () => ({
            populate: () => ({
              lean: async () => [
                {
                  _id: 'b1',
                  companyName: 'TechCorp',
                  boothNumber: 10,
                  exhibitor: {
                    _id: 'u1',
                    name: 'TechCorp Exhibitor',
                    email: 'contact@techcorp.com',
                    companyDetails: { companyName: 'TechCorp' }
                  }
                }
              ]
            })
          })
        };
      };

      const req = { query: { query: 'tech' } };
      let resStatus = 200;
      let resData = null;
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: (data) => {
          resData = data;
        }
      };

      await searchExhibitors(req, res);

      assert.strictEqual(resStatus, 200);
      assert.strictEqual(resData.success, true);
      assert.strictEqual(resData.count, 1);
      assert.deepStrictEqual(findFilter.$or[0], { companyName: { $regex: 'tech', $options: 'i' } });
      console.log('PASS: Normal text search produces expected case-insensitive regex filter');
    } finally {
      Booth.find = origBoothFind;
    }
  }

  // 4. Controller searchExhibitors escapes regex metacharacters in MongoDB filter
  {
    console.log('Test 4: searchExhibitors escapes malicious ReDoS input in $regex filter');
    const origBoothFind = Booth.find;
    let findFilter = null;

    try {
      Booth.find = (filter) => {
        findFilter = filter;
        return {
          populate: () => ({
            populate: () => ({
              lean: async () => []
            })
          })
        };
      };

      const req = { query: { query: '(a+)+.*' } };
      let resStatus = 200;
      let resData = null;
      const res = {
        status: (code) => {
          resStatus = code;
          return res;
        },
        json: (data) => {
          resData = data;
        }
      };

      await searchExhibitors(req, res);

      assert.strictEqual(resStatus, 200);
      assert.strictEqual(resData.success, true);
      assert.deepStrictEqual(findFilter.$or[0], {
        companyName: { $regex: '\\(a\\+\\)\\+\\.\\*', $options: 'i' }
      });
      console.log('PASS: Adversarial query escaped to literal string in MongoDB $regex filter');
    } finally {
      Booth.find = origBoothFind;
    }
  }

  console.log('\nAll searchRedosGuard regression tests passed successfully!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
