/* Numer wersji przy skryptach i stylach w index.html. Bez niego przeglądarka potrafi połączyć nową stronę
   ze starym skryptem z pamięci i przyciski przestają działać.
   Po zmianie w js/ albo css/ uruchom: node tools/version.js */
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.join(__dirname, '..'), page = path.join(root, 'index.html');
const stamp = (html) => html.replace(/((?:src|href)=")((?:js|css)\/[\w.-]+)(?:\?v=\w+)?"/g, (m, attr, file) => {
  const text = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
  return `${attr}${file}?v=${crypto.createHash('sha256').update(text).digest('hex').slice(0, 8)}"`;
});
module.exports = { page, stamp };
if (require.main === module) fs.writeFileSync(page, stamp(fs.readFileSync(page, 'utf8')));
