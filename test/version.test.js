const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs');
const { page, stamp, label, number, next, committed, MARK } = require('../tools/version.js');
const html = fs.readFileSync(page, 'utf8');
test('index.html wskazuje aktualne wersje skryptów i stylów', () => {
  assert.ok(html === stamp(html), 'uruchom: node tools/version.js');
});
test('numer wersji na stronie zgadza się z version.json i rośnie przy każdej zmianie gry', () => {
  assert.strictEqual(html.match(MARK)[1], number(), 'uruchom: node tools/version.js');
  assert.strictEqual(next(html, number(), committed('index.html'), committed('version.json')), number(), 'uruchom: node tools/version.js');
  const old = label(html, '1.9'), info = '{ "version": "1.9" }';
  assert.strictEqual(next(old, '1.9', old, info), '1.9'); // bez zmian
  assert.strictEqual(next(old + ' ', '1.9', old, info), '1.10'); // zmiana
  assert.strictEqual(next(old + ' ', '1.10', old, info), '1.10'); // numer już podbity
});
