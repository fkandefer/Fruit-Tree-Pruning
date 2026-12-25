/* „Co zrobić inaczej”: dla każdej informacji z oceny wskazuje na drzewie właściwe cięcie.
   Wynik: { scene, text, mine, cut, stay, mark }
     scene: 'before' (drzewo w chwili cięcia) albo 'after' (drzewo rok później)
     mine: Twoje cięcia, cut: gdzie należało ciąć, stay: co należało zostawić, mark: samo wskazanie gałęzi. */
(function () {
  const Sad = globalThis.Sad;
  const { T } = Sad;
  const make = (text, o) => Object.assign({ scene: 'before', text, mine: [], cut: [], stay: [], mark: [] }, o);
  const how = (type) => T(Sad.GUIDE.find((g) => g[0] === type)[2]);

  function item(tree, i) {
    const c = i.cut, b = tree.branches[c.b], mine = [c];
    if (i.verdict === 'good') return make(T('Nic: to cięcie jest takie, jak trzeba.'), { mine });
    if (!i.flaw) return make(T('Nic nie musisz zmieniać. Pilnuj tylko, żeby takich cięć nie było za dużo naraz.'), { mine });
    if (b.tag) {
      const right = Sad.rightCut(tree, b), much = right.s > c.s + 0.5;
      const intro = much ? T('Obcięte za dużo: cięcie powinno wypaść dalej od nasady.') : i.verdict === 'soso' ? T('Wybór dobry, tylko miejsce cięcia inne.') : T('Tę gałąź trzeba ciąć w innym miejscu.');
      return make(intro + ' ' + how(b.tag.type), { mine, cut: [right], stay: much ? [c] : [] });
    }
    const others = [...new Set(i.solved)].map((id) => tree.branches[id]).filter((x) => x.tag && x.id !== b.id);
    if (others.length) {
      const rubs = others.every((x) => x.tag.partner === b.id);
      return make(rubs ? T('Zostaw tę gałąź, a wytnij u nasady tę, która się o nią ociera.') : T('Zostaw tę gałąź i wytnij tylko to, co sprawia kłopot.'),
        { mine, stay: [c], cut: others.map((x) => Sad.rightCut(tree, x)) });
    }
    const text = b.kind === 'trunk' ? T('Zostaw przewodnik w całości. Drzewo obniża się dopiero wtedy, gdy czub ucieknie ponad koronę, i zawsze tuż nad silną boczną gałęzią.')
      : b.kind === 'spur' ? T('Zostaw go. Wycinaj tylko krótkopędy z zaschniętym owocem.')
        : b.kind === 'stem' ? T('Zostaw ten pęd w całości. Gdy się zestarzeje, wytnij go przy samej ziemi.')
          : b.kind === 'shoot' ? T('Zostaw ten pęd w całości. Jeśli w tym miejscu jest za gęsto, wytnij go całego u nasady.')
            : T('Zostaw tę gałąź w całości. Jeśli jest za długa, skróć ją tuż za bocznym odgałęzieniem, które przejmie wzrost.');
    return make(text, { mine, stay: [c] });
  }
  function missed(tree, m) {
    const b = tree.branches[m.b];
    return make(T('To trzeba było wyciąć.') + ' ' + how(b.tag.type), { cut: [Sad.rightCut(tree, b)] });
  }

  /* Za dużo naraz: które cięcia odłożyć, żeby zmieścić się w granicy. Najpierw odpadają błędne, na końcu pilne. */
  function postpone(tree, rep) {
    const rank = (i) => (i.verdict === 'bad' ? -2 : i.verdict === 'soso' ? -1 : (tree.branches[i.cut.b].tag ? Sad.PROBLEMS[tree.branches[i.cut.b].tag.type].w : 0));
    const queue = rep.items.slice().sort((a, b) => rank(a) - rank(b)), out = [];
    while (queue.length && Sad.removedFraction(tree, queue.map((i) => i.cut)) > rep.limit) out.push(queue.shift().cut);
    return out;
  }
  const tooMuch = (tree, rep) => make(T('Część cięć odłóż na kolejne zimy. Najpierw wytnij to, co martwe, chore i złamane, a zdrowych gałęzi nie ruszaj.'), { stay: postpone(tree, rep) });
  /* Leszczyna: odrosty, które należało zostawić na wymianę. */
  const tooFew = (tree, rep) => make(T('Zostaw kilka mocnych odrostów rozłożonych dookoła. Za kilka lat zastąpią najstarsze pędy.'),
    { stay: rep.items.map((i) => i.cut).filter((c) => { const g = tree.branches[c.b].tag; return g && g.type === 'sprout'; }).slice(0, rep.short) });

  /* Zdarzenia z trybu „Upływ czasu”. before = { tree, rep }, after = stan rok później. */
  const DISEASE = ['canker', 'blight', 'gum'];
  const NOW = { shadeDead: ['dead'], waterOld: ['water'], regrow: ['water'], broke: ['broken'], crossWound: ['cross', ...DISEASE], spread: DISEASE, sick: DISEASE,
    sickDead: ['dead', ...DISEASE], suckerLeft: ['sucker'], tall: ['top'], oldStem: ['old'], sproutsBack: ['sprout'], sproutsMono: ['sprout'] };
  function event(e, before, after) {
    const text = T(Sad.EVENTS[e.id][4]), items = before.rep.items, tree = after.tree;
    const mark = e.branch != null ? [{ b: e.branch, s: tree.branches[e.branch].parent < 0 ? tree.branches[e.branch].len * 0.75 : 0 }] : [];
    const join = (list) => list.map((i) => item(before.tree, i)).reduce((a, f) => { ['mine', 'cut', 'stay'].forEach((k) => a[k].push(...f[k])); return a; }, make(text));
    if (e.id === 'heading' || e.id === 'budIn') return join(items.filter((i) => i.pos.at === 'mid' && before.tree.branches[i.cut.b].parent >= 0));
    if (e.id === 'stub') return join(items.filter((i) => i.pos.at === 'stub'));
    if (e.id === 'topCut' || e.id === 'dead') return join(items.filter((i) => before.tree.branches[i.cut.b].parent < 0));
    if (e.id === 'delay' || e.id === 'smaller') return join(items.filter((i) => i.verdict !== 'good'));
    if (e.id === 'regrowMax') return make(text, { stay: postpone(before.tree, before.rep) });
    if (e.id === 'leaderLeft') return make(text, { cut: [Sad.rightCut(before.tree, before.tree.branches[0])] });
    if (['shade', 'thicket', 'onYear', 'offYear'].includes(e.id)) return make(text, { scene: 'after', cut: Sad.yearPlan(after) });
    if (NOW[e.id]) {
      const fits = (c) => NOW[e.id].includes(tree.branches[c.b].tag.type);
      let cut = Sad.ideal(tree).filter(fits);
      // gałąź może siedzieć na innej, też do wycięcia, i wtedy wzorzec jej osobno nie wymienia
      if (!cut.length) cut = tree.branches.filter((b) => b.tag).map((b) => Sad.rightCut(tree, b)).filter(fits);
      return make(text, { scene: 'after', cut, mark: cut.length ? [] : mark });
    }
    return make(text, { scene: 'after', mark });
  }

  Sad.fix = { item, missed, tooMuch, tooFew, event };
})();
