const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const domainPath = path.join(__dirname, '..', 'src', 'lib', 'domain.ts');
const source = fs.readFileSync(domainPath, 'utf8');
const javascript = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 });
const moduleObject = { exports: {} };
vm.runInNewContext(javascript, { module: moduleObject, exports: moduleObject.exports });
const { extractApiError, validateImageUpload } = moduleObject.exports;

const backendError = {
  response: {
    status: 503,
    data: {
      error: {
        message: 'Image upload is unavailable because this Firebase project billing account is closed. The image was not accepted.',
        code: 'request_error',
      },
    },
  },
};

assert.match(extractApiError(backendError), /billing account is closed/i);
assert.match(extractApiError(backendError), /image was not accepted/i);
assert.match(
  extractApiError({ response: { status: 403, data: { detail: 'accountDisabled: billing account closed' } } }),
  /configure a compatible image-storage provider/i,
);
assert.equal(validateImageUpload({ name: 'photo.png', type: 'image/png', size: 128 }), null);
assert.match(validateImageUpload({ name: 'cleanup.mp4', type: 'video/mp4', size: 128 }), /video uploads are disabled/i);
assert.match(validateImageUpload({ name: 'report.txt', type: 'text/plain', size: 128 }), /unsupported file type/i);
assert.match(validateImageUpload({ name: 'large.png', type: 'image/png', size: 4 * 1024 * 1024 + 1 }), /4 MB or smaller/i);
console.log('Frontend upload error handling passed.');
