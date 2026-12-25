const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs');
const { page, stamp } = require('../tools/version.js');
test('index.html wskazuje aktualne wersje skryptów i stylów', () => {
  const html = fs.readFileSync(page, 'utf8');
  assert.ok(html === stamp(html), 'uruchom: node tools/version.js');
});
