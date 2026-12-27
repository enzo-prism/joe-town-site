(() => {
  const $ = (s) => document.querySelector(s);
  const fmt = (n) => n.toLocaleString('en-US');
  const range = $('.party-view input'),
    party = $('.party-view'),
    blimp = $('#blimp'),
    count = $('#count'),
    cheer = $('#cheer');
  // The party belongs to the year that is about to start, or has just begun.
  const today = new Date(),
    year = today.getFullYear() + (today.getMonth() > 5 ? 1 : 0);
  let flight, timer;
  function show(number) {
    count.hidden = false;
    count.replaceChildren(
      ...[...String(number)].map((digit) => {
        const b = document.createElement('b');
        b.style.setProperty('--digit', digit);
        return b;
      }),
    );
  }
  function reset() {
    clearTimeout(timer);
    flight?.cancel();
    blimp.hidden = count.hidden = true;
    party.querySelectorAll('.burst').forEach((burst) => burst.remove());
    cheer.textContent = '';
  }
  function decorate() {
    party.style.setProperty('--edge', 100 - Number(range.value) + '%');
    range.setAttribute('aria-valuetext', range.value + '% decorated');
  }
  range.oninput = () => {
    if (Number(range.value) < 100) reset();
    decorate();
  };
  decorate();
  function midnight(moving) {
    show(year);
    cheer.textContent = 'Happy New Year! Welcome to ' + year + '.';
    if (!moving) return;
    [
      [22, 26, 42],
      [74, 20, 190],
      [48, 14, 320],
      [34, 40, 262],
      [66, 42, 24],
    ].forEach(([x, y, hue], i) => {
      const burst = document.createElement('span');
      burst.className = 'burst';
      burst.style.cssText = `left:${x}%;top:${y}%;--hue:${hue};--wait:${i * 0.35}s`;
      for (let n = 0; n < 12; n++) {
        const spark = document.createElement('u');
        spark.style.setProperty('--turn', n * 30 + 'deg');
        burst.append(spark);
      }
      party.append(burst);
    });
  }
  $('#midnight').hidden = false;
  $('#midnight').onclick = () => {
    const moving = document.documentElement.classList.contains('moving');
    reset();
    range.value = 100;
    decorate();
    blimp.hidden = false;
    if (!moving) return midnight(false);
    flight = blimp.animate(
      [
        { left: '-24%', top: '16%', rotate: '-5deg' },
        { left: '34%', top: '3%', rotate: '3deg' },
        { left: '76%', top: '5%', rotate: '0deg' },
      ],
      { duration: 4200, easing: 'ease-in-out' },
    );
    let left = 5;
    cheer.textContent = 'Five seconds to midnight!';
    (function tick() {
      if (!left) return midnight(true);
      show(left--);
      timer = setTimeout(tick, 800);
    })();
  };
  const from = $('#from-land'),
    to = $('#to-land');
  const borders = [
    { hall: 1, size: 36, price: 0 },
    ...[...document.querySelectorAll('#land tbody tr')].map((row) => {
      const cells = [...row.cells].map((c) => parseInt(c.textContent.replaceAll(',', ''), 10));
      return { hall: cells[0], size: cells[1], price: cells[3] };
    }),
  ];
  borders.forEach(({ size, hall }, i) => {
    const label = size + ' × ' + size + (i ? ' · Hall ' + hall : ' · Original');
    if (i < borders.length - 1) from.add(new Option(label, i));
    if (i) to.add(new Option(label, i));
  });
  function calculate() {
    const start = Number(from.value);
    for (const o of to.options) o.disabled = Number(o.value) <= start;
    if (Number(to.value) <= start) to.value = String(start + 1);
    const goal = Number(to.value),
      end = borders[goal];
    const total = borders.slice(start + 1, goal + 1).reduce((a, b) => a + b.price, 0);
    const extra = end.size ** 2 - borders[start].size ** 2;
    $('#total').innerHTML =
      '<strong>+' +
      fmt(extra) +
      ' tiles</strong><br>' +
      fmt(total) +
      ' gold · ' +
      fmt(total) +
      ' corn<br>Requires Hall ' +
      end.hall +
      ' · ' +
      fmt(end.size ** 2) +
      ' tiles total';
    const grid = $('#boundary');
    grid.style.setProperty('--size', end.size / 56);
    grid.style.setProperty('--start', borders[start].size / end.size);
  }
  to.value = '5';
  from.onchange = to.onchange = calculate;
  calculate();
  $('.plan').hidden = $('#boundary').hidden = false;
  const level = $('#coop-level');
  level.oninput = () => {
    const reward = fmt(Number(level.value) * 1600);
    $('#egg-pay').textContent = 'Hall ' + level.value + ' · ' + reward + ' gold and ' + reward + ' corn';
  };
  level.oninput();
  $('.coop-hall').hidden = false;
})();

(() => {
  const $ = (s) => document.querySelector(s);
  const light = $('#night'),
    scene = $('.sun-track .sun-photo');
  let choice = $('.sun-choices a'),
    night = false;
  function picture(link, src, alt) {
    const img = link.querySelector('img');
    link.href = img.src = src;
    img.alt = alt;
    img.loading = 'eager';
    if (document.documentElement.classList.contains('moving'))
      img.animate([{ opacity: 0.65, scale: 1.025 }, {}], { duration: 320, easing: 'ease-out' });
  }
  function update() {
    const hall = choice.dataset.hall;
    $('#sun-version').textContent = 'Hall ' + hall + ' · 54.1' + (night ? ' · Night' : '');
    light.textContent = night ? 'Back to daylight' : 'See it at night';
    light.setAttribute('aria-pressed', String(night));
    picture(
      scene,
      night ? choice.dataset.night : choice.getAttribute('href'),
      'Hall ' + hall + ' in Joe Town 54.1' + (night ? ' at night' : ''),
    );
  }
  function wire(selector, fn) {
    const links = [...document.querySelectorAll(selector)];
    links.forEach(
      (link) =>
        (link.onclick = (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          links.forEach((a) => a.removeAttribute('aria-current'));
          link.setAttribute('aria-current', 'true');
          fn(link);
        }),
    );
    return links;
  }
  wire('.sun-choices a', (link) => {
    choice = link;
    $('.sun-story p').textContent = link.dataset.story;
    $('.sun-story h2').textContent = link.querySelector('strong').textContent;
    update();
  })[0].setAttribute('aria-current', 'true');
  light.hidden = false;
  light.onclick = () => {
    night = !night;
    update();
  };
  wire('.dock-links a', (link) => {
    picture($('.dock-shot'), link.getAttribute('href'), link.textContent + ' preview in Joe Town');
    $('#dock-story').textContent = link.dataset.story;
  });
})();
