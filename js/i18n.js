/* Języki. Polski tekst jest kluczem, angielski siedzi w js/en.js.
   T('Krok {0} z {1}', 2, 9) podstawia argumenty w miejsce {n}. */
(function () {
  const Sad = (globalThis.Sad = globalThis.Sad || {});
  Sad.lang = 'pl';
  Sad.EN = {};
  Sad.missing = new Set(); // braki w słowniku, sprawdzane w testach
  Sad.T = function (key, ...args) {
    let s = key;
    if (Sad.lang === 'en') {
      if (Object.prototype.hasOwnProperty.call(Sad.EN, key)) s = Sad.EN[key];
      else Sad.missing.add(key);
    }
    return s.replace(/\{(\d)\}/g, (m, i) => args[i]);
  };
})();
