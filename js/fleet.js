(() => {
  const $ = (selector) => document.querySelector(selector),
    chapters = window.campaign;
  const moving = () => document.documentElement.classList.contains('moving');
  const pad = (n) => String(n).padStart(2, '0');
  const sector = $('#sector'),
    cleared = $('#cleared');
  const ports = Array.from({ length: 6 }, (_, i) => {
    const button = document.createElement('button');
    button.innerHTML = '<i class="miniature" aria-hidden="true"></i><span></span>';
    button.style.setProperty('--frame', i);
    button.onclick = () => select(chapter * 6 + i + 1);
    $('#ports').append(button);
    return button;
  });
  chapters.forEach(({ title }, i) => sector.add(new Option(pad(i + 1) + ' / ' + title, i)));
  let chapter = -1,
    current,
    pendingLink;
  function loot() {
    const fort = chapters[chapter].forts[(current - 1) % 6];
    for (const k of ['gold', 'corn', 'relics'])
      $('#' + k).textContent = Math.floor(fort[k] * (cleared.checked ? 0.15 : 1)).toLocaleString('en-US');
    $('#bounty').textContent = cleared.checked
      ? 'A cleared fort offers 15% of its original loot.'
      : current % 6 === 0
        ? 'Beat the boss for 85 War Ore and this biome’s scenery.'
        : 'The sixth fort in each chapter holds the boss.';
  }
  function select(num, update = true) {
    current = num;
    const next = Math.floor((current - 1) / 6),
      changed = chapter !== next;
    chapter = next;
    const { forts, title, biome, effect, boss, clan } = chapters[chapter],
      fort = forts[(num - 1) % 6];
    sector.value = String(chapter);
    if (changed) {
      $('#ports').style.setProperty('--art', 'url("../images/fleet/fleet' + (chapter + 1) + '.webp")');
      $('.airspace').style.setProperty('--hue', (198 + chapter * 31) % 360);
    }
    ports.forEach((p, i) => {
      const f = forts[i],
        selected = num === f.id;
      p.setAttribute('aria-pressed', String(selected));
      p.setAttribute('aria-label', 'Stage ' + pad(f.id) + (i === 5 ? ' / Boss' : '') + ', ' + f.name);
      p.querySelector('span').textContent = pad(f.id) + (i === 5 ? ' / Boss' : '');
      if (changed && moving())
        p.animate([{ translate: '0 -18px', opacity: 0.3 }, {}], {
          duration: 300,
          delay: i * 45,
          easing: 'ease-out',
        });
    });
    $('#designation').textContent = 'Stage ' + num + ' / 120 · Hall ' + fort.hall;
    $('#fort').textContent = fort.name;
    $('#opponent').textContent = num % 6 === 0 ? 'Boss · ' + boss : clan;
    $('#terrain').textContent = biome;
    $('#condition').textContent = effect;
    loot();
    const link = $('#related');
    link.href = chapter >= 10 ? 'atlas.html#hall-' + (chapter + 1) : chapter ? '#wars' : '#raid';
    link.textContent =
      chapter >= 10 ? 'Fly ' + title + ' ↗' : chapter ? 'Try the war board ↓' : 'Watch the raid ↓';
    // Rapid keyboard navigation can hit WebKit's history rate limit.
    clearTimeout(pendingLink);
    if (update) pendingLink = setTimeout(() => history.replaceState(null, '', '#stage-' + num), 150);
  }
  function deepLink() {
    clearTimeout(pendingLink);
    const value = Number(location.hash.match(/^#stage-(\d+)$/)?.[1]);
    if (value >= 1 && value <= 120) select(value, false);
    else if (!current) select(6, false);
  }
  sector.onchange = () => select(Number(sector.value) * 6 + 1);
  $('#prev-sector').onclick = () => select(((chapter + 19) % 20) * 6 + 1);
  $('#next-sector').onclick = () => select(((chapter + 1) % 20) * 6 + 1);
  $('#captain').onclick = () => {
    select(chapter * 6 + 6);
    ports[5].focus({ preventScroll: true });
  };
  cleared.onchange = loot;
  // Without JS the fragment lands on a directory entry. Enhanced links show the scout instead.
  document.querySelectorAll('#index-list li[id]').forEach((li) => li.removeAttribute('id'));
  deepLink();
  addEventListener('hashchange', deepLink);
  $('#scout').hidden = false;
  const search = $('#fort-search');
  const rows = [...document.querySelectorAll('#index-list article')];
  const clean = (s) => s.trim().toLowerCase().replace(/[’']/g, '');
  function searchStages() {
    const term = clean(search.value);
    let count = 0;
    for (const article of rows) {
      const group = clean(
        article.querySelector('h3').textContent + ' ' + article.querySelector('p').textContent,
      );
      const start = count;
      for (const li of article.querySelectorAll('li')) {
        const n = li.querySelector('span').textContent;
        const stage = li.querySelector('a').lastChild.textContent;
        li.hidden = /^\d+$/.test(term)
          ? Number(term) !== Number(n)
          : !clean(group + ' ' + stage).includes(term);
        if (!li.hidden) count++;
      }
      article.hidden = count === start;
    }
    $('#found').textContent = count ? count + (count === 1 ? ' fort' : ' forts') : 'No match. Try 1–120.';
  }
  $('#index-list').onclick = (e) => {
    const a = e.target.closest('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const n = Number(a.hash.slice(7));
    select(n);
    ports[(n - 1) % 6].focus({ preventScroll: true });
    $('#scout').scrollIntoView();
  };
  search.oninput = searchStages;
  $('.finder').hidden = false;
  searchStages();

  // Each board uses illustrative scores and the game's suggestion rule.
  let round = 0;
  const board = $('#rivals');
  function exercise() {
    const fleet = (round % 5) + 21;
    const forts = Array.from({ length: 5 }, (_, i) => ({
      hall: 4 + ((i * 3 + round) % 5),
      stars: [2, 1, 3, 1, 2][(i + round) % 5],
    }));
    const best = [...forts].sort((a, b) => a.stars - b.stars || a.hall - b.hall)[0];
    $('#verdict').textContent = 'Fleet ' + pad(round + 1) + ' · Choose one of the five forts.';
    board.style.setProperty('--art', 'url("../images/fleet/fleet' + fleet + '.webp")');
    board.replaceChildren();
    forts.forEach((fort, i) => {
      const b = document.createElement('button');
      b.setAttribute('aria-pressed', 'false');
      b.style.setProperty('--frame', i);
      b.setAttribute('aria-label', 'Hall ' + fort.hall + ', ' + fort.stars + ' of 3 stars earned');
      b.innerHTML =
        '<i class="miniature" aria-hidden="true"></i><span>Hall ' +
        fort.hall +
        '</span><strong aria-hidden="true">' +
        '★'.repeat(fort.stars) +
        '☆'.repeat(3 - fort.stars) +
        '</strong>';
      b.onclick = () => {
        for (const other of board.children) other.setAttribute('aria-pressed', String(other === b));
        $('#verdict').textContent =
          fort === best
            ? 'Correct. Hall ' + best.hall + ' has two stars left and wins the lower Hall tie.'
            : fort.stars === best.stars
              ? 'Two stars left. Can you find a lower Hall with the same score?'
              : fort.stars === 3
                ? 'This fort already has all three stars. Look for one with just one star.'
                : 'Only one star left here. Look for a fort with two empty stars.';
      };
      board.append(b);
    });
    round++;
  }
  $('#rematch').onclick = exercise;
  exercise();
  $('.exercise').hidden = false;
  document.querySelectorAll('video').forEach(
    (v) =>
      (v.onplay = () =>
        document.querySelectorAll('video').forEach((other) => {
          if (v !== other) other.pause();
        })),
  );
})();
