/* Wszystkie teksty, które wymagają tłumaczenia: tabele, wywołania T() w kodzie i index.html. */
const fs = require('node:fs'), path = require('node:path');
module.exports = function keys() {
  const { Sad } = globalThis, out = new Set(), add = (s) => s && out.add(s);
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  Sad.SPECIES.forEach((s) => [s.name, s.fruit, s.intro].forEach(add));
  Sad.SCENARIOS.forEach((s) => [s.name, s.age, s.brief, ...s.tips].forEach(add));
  Sad.STOCKS.forEach((s) => [s.name, s.label, ...Object.values(s.about)].forEach(add));
  Sad.STOCK_TEXTS.forEach(add);
  [Sad.PROBLEMS, ...Object.values(Sad.LOCAL)].forEach((t) => Object.values(t).forEach((p) => [p.name, p.why, p.left, p.disease].forEach(add)));
  Object.values(Sad.REASON).forEach(add);
  Sad.GUIDE.forEach((g) => { add(g[1]); add(g[2]); });
  Object.values(Sad.EVENTS).forEach((e) => { add(e[1]); add(e[2]); add(e[4]); });
  // literały w T(...), także z operatorem ?:, oraz stałe i formy liczby mnogiej
  ['js/judge.js', 'js/lesson.js', 'js/fix.js', 'js/main.js', 'js/shots.js', 'js/photo.js'].forEach((f) => {
    const src = read(f);
    for (const m of src.matchAll(/\bT\(((?:'[^'\n]*'|[^'()\n])*)/g)) for (const q of m[1].matchAll(/'([^'\n]*)'/g)) add(q[1]);
    if (f === 'js/photo.js') return; // reszta literałów to identyfikatory
    for (const m of src.matchAll(/(?:const [A-Z_]+ = |return |plural\([^']*|\? |: )'([^'\n]*)'/g)) add(m[1]);
    for (const m of src.matchAll(/plural\([^']*'([^']*)', '([^']*)', '([^']*)'/g)) [m[1], m[2], m[3]].forEach(add);
  });
  // grow.js: teksty zaczynają się wielką literą i mają spację, reszta to identyfikatory
  for (const m of read('js/grow.js').matchAll(/'([^'\n]*)'/g)) if (/^(1 rok|\{0\} lata?)$|^[A-ZŁŚŻ].* .*[a-ząćęłńóśźż.]$/.test(m[1]) && !Object.values(Sad.SOURCES).some((s) => s[0] === m[1])) add(m[1]);
  for (const m of read('js/main.js').matchAll(/\['\w+', '#\w{6}', '([^']*)'\]/g)) add(m[1]);
  for (const m of read('js/shots.js').matchAll(/\['\w*', '([^']*)'\]/g)) add(m[1]);
  for (const m of read('js/photo.js').matchAll(/(?:name|brief): (?:F\.blank \? '([^']*)' : )?'([^']*)'/g)) { add(m[1]); add(m[2]); }
  const html = read('index.html').replace(/<script[\s\S]*?<\/script>|<div class="lang"[\s\S]*?<\/div>/g, '');
  const body = html.slice(html.indexOf('<body>'));
  for (const m of body.matchAll(/>([^<>]+)</g)) if (/\p{L}/u.test(m[1])) add(m[1].trim());
  for (const m of body.matchAll(/(?:aria-label|title)="([^"]+)"/g)) add(m[1]);
  add(html.match(/<title>(.*?)<\/title>/)[1]);
  // odsiewa identyfikatory i wartości techniczne
  return [...out].filter((s) => s.trim() === s && /[ąćęłńóśźż]|^[A-ZŁŚŻ←]| /i.test(s) && !/^(stem|bad|soso|good|base|lateral|stub|mid|en|pl|spur|shoot|trunk|c|m|auto|smooth|nearest|text|cut|end|mine|ideal|water|sprout|pl-PL|en-GB|http:.*|img|middle|hidden|none|round|visible|th|td|before|after|jablon|B|top|edit|draw|pick|side|front|no-store|low|silna|polkarlowa|karlowa)$/.test(s));
};
