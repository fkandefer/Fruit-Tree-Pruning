/* Wersja gry. Uruchom przed commitem, po każdej zmianie w js/, css/ albo index.html: node tools/version.js
   1. Podbija numer gry (version.json i index.html), jeśli gra różni się od tej z ostatniego commita. Kolejne uruchomienia
      przed tym samym commitem już go nie zmieniają. Większy skok, np. na 2.0, wpisz ręcznie w version.json.
   2. Dopisuje skróty treści do adresów skryptów i stylów. Bez nich przeglądarka potrafi połączyć nową stronę
      ze starym skryptem z pamięci i przyciski przestają działać. */
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '..'), page = path.join(root, 'index.html'), info = path.join(root, 'version.json');
const stamp = (html) => html.replace(/((?:src|href)=")((?:js|css)\/[\w.-]+)(?:\?v=\w+)?"/g, (m, attr, file) => {
  const text = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  return `${attr}${file}?v=${crypto.createHash('sha256').update(text).digest('hex').slice(0, 8)}"`;
});
const MARK = /data-version="([^"]*)"/;
const number = () => JSON.parse(fs.readFileSync(info, 'utf8')).version;
const label = (html, version) => html.replace(MARK, `data-version="${version}"`);
/* Plik z ostatniego commita albo null (brak gita, brak pliku). */
function committed(file) {
  try { return execFileSync('git', ['show', 'HEAD:' + file], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; }
}
/* Numer dla strony html: następny, jeśli gra się zmieniła, a numer jeszcze nie. */
function next(html, version, oldHtml, oldInfo) {
  if (!oldHtml || !oldInfo || JSON.parse(oldInfo).version !== version || label(oldHtml, '') === label(html, '')) return version;
  const [big, small] = version.split('.').map(Number);
  return `${big}.${small + 1}`;
}
module.exports = { page, stamp, label, number, next, committed, MARK };
if (require.main === module) {
  const html = stamp(fs.readFileSync(page, 'utf8')), version = next(html, number(), committed('index.html'), committed('version.json'));
  fs.writeFileSync(info, `{ "version": "${version}" }\n`);
  fs.writeFileSync(page, label(html, version));
  console.log('wersja ' + version);
}
