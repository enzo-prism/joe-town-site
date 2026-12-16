(() => {
  const worlds = [...document.querySelectorAll('.world')];
  const panels = worlds.map((link) => document.querySelector(link.hash));
  const stepper = document.querySelector('.world-step');
  const [back, next] = stepper.querySelectorAll('button');
  const reduced = () => !document.documentElement.classList.contains('moving');
  const satellite = document.querySelector('.satellite');
  const search = document.querySelector('#search');
  const allStages = document.querySelector('#reset-find');
  const log = document.querySelector('#stages');
  const point = (n) => {
    const style = worlds[n].style;
    return [parseFloat(style.getPropertyValue('--x')), parseFloat(style.getPropertyValue('--y'))];
  };
  let selected = 0,
    flight;
  function travel(from, to) {
    const [x, y] = point(from),
      [dx, dy] = point(to);
    flight?.cancel();
    satellite.hidden = false;
    satellite.style.left = dx + '%';
    satellite.style.top = dy + '%';
    if (from === to || reduced()) return;
    flight = satellite.animate(
      [
        { left: x + '%', top: y + '%', rotate: '0deg' },
        {
          left: (x + dx) / 2 + '%',
          top: Math.max(5, (y + dy) / 2 - 12) + '%',
          rotate: dx > x ? '15deg' : '-15deg',
        },
        { left: dx + '%', top: dy + '%', rotate: '0deg' },
      ],
      { duration: 540, easing: 'cubic-bezier(.23,.72,.22,1)' },
    );
  }
  for (const panel of panels) {
    const btn = document.createElement('button');
    btn.className = 'textlink jump-stages';
    btn.textContent = 'View six stages ↓';
    btn.onclick = () => {
      search.value = panel.querySelector('h2').textContent;
      filter();
      // Opening the keyboard here obscures the very results the visitor asked for.
      document.querySelector('.stage-index li:not([hidden]) a')?.focus({ preventScroll: true });
      log.scrollIntoView();
    };
    panel.append(btn);
  }
  function select(index) {
    const from = selected;
    selected = (index + worlds.length) % worlds.length;
    travel(from, selected);
    worlds.forEach((el, i) => {
      if (selected === i) el.setAttribute('aria-current', 'true');
      else el.removeAttribute('aria-current');
      panels[i].hidden = i !== selected;
    });
    const panel = panels[selected];
    stepper.querySelector('span').textContent = 'World ' + String(selected + 1).padStart(2, '0') + ' / 10';
    if (!reduced()) {
      panel.animate([{ opacity: 0.35, translate: '0 8px' }, {}], { duration: 300, easing: 'ease-out' });
      panel.querySelector('img').animate([{ scale: 0.65, rotate: '-8deg' }, {}], {
        duration: 490,
        easing: 'cubic-bezier(.2,.85,.2,1.18)',
      });
    }
  }
  function load() {
    const target = worlds.findIndex((el) => el.hash === location.hash);
    select(target === -1 ? 0 : target);
  }
  function go(index, fromIndex = false) {
    select(index);
    history.replaceState(null, '', worlds[selected].hash);
    if (fromIndex) {
      worlds[selected].focus({ preventScroll: true });
      document.querySelector('.constellation').scrollIntoView({ block: 'start' });
    }
  }
  stepper.hidden = false;
  back.onclick = () => go(selected - 1);
  next.onclick = () => go(selected + 1);
  load();
  addEventListener('hashchange', load);
  // The anchor also works as a static destination without scripts.
  document.querySelectorAll('a[href^="#hall-"]').forEach((link) =>
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      go(
        worlds.findIndex((item) => item.hash === link.hash),
        link.closest('.stage-index'),
      );
    }),
  );
  const chapters = [...document.querySelectorAll('.stage-index article')];
  const normalize = (s) => s.trim().toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ');
  function filter() {
    let count = 0;
    const q = normalize(search.value);
    allStages.hidden = !q;
    chapters.forEach((ch) => {
      const group = normalize(ch.querySelector('h3').textContent + ' ' + ch.querySelector('p').textContent);
      const before = count;
      for (const row of ch.querySelectorAll('li')) {
        const number = row.querySelector('span').textContent;
        const name = normalize(row.querySelector('a').lastChild.textContent);
        row.hidden = /^\d+$/.test(q)
          ? number !== q
          : !normalize(number + ' ' + name + ' ' + group).includes(q);
        if (!row.hidden) count++;
      }
      ch.hidden = count === before;
    });
    document.querySelector('#matches').textContent = count
      ? count + (count === 1 ? ' stage' : ' stages')
      : 'No matches. Try stages 61–120.';
  }
  allStages.onclick = () => {
    search.value = '';
    filter();
    search.focus({ preventScroll: true });
  };
  search.oninput = filter;
  document.querySelector('.finder').hidden = false;
  filter();
})();
