(() => {
  const $ = (s) => document.querySelector(s);
  const fmt = (n) => n.toLocaleString('en-US');
  const range = $('.winter-view input'),
    winter = $('.winter-view'),
    sleigh = $('#sleigh');
  let flight;
  range.oninput = () => {
    if (Number(range.value) < 100) {
      flight?.cancel();
      sleigh.hidden = true;
      $('#delivery').textContent = '';
    }
    winter.style.setProperty('--edge', 100 - Number(range.value) + '%');
    range.setAttribute('aria-valuetext', range.value + '% winter');
  };
  range.oninput();
  $('#post').hidden = false;
  $('#post').onclick = () => {
    flight?.cancel();
    range.value = 100;
    range.oninput();
    sleigh.hidden = false;
    $('#delivery').textContent = 'Santa Joe has arrived. Happy holidays!';
    if (document.documentElement.classList.contains('moving')) {
      flight = sleigh.animate(
        [
          { left: '-23%', top: '40%', rotate: '-12deg' },
          { left: '33%', top: '1%', rotate: '-6deg' },
          { left: '70%', top: '18%', rotate: '12deg' },
          { left: '78%', top: '6%', rotate: '-6deg' },
        ],
        { duration: 2700, easing: 'ease-in-out' },
      );
    }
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
  const compare = $('#old-town'),
    scene = $('.sun-track .sun-photo');
  const earlier = { 1: 'images/fleet/sun-old1.webp', 9: 'images/fleet/sun-old9.webp' };
  let hall = 1,
    previous = false;
  function picture(link, src, alt) {
    const img = link.querySelector('img');
    link.href = img.src = src;
    img.alt = alt;
    img.loading = 'eager';
    if (document.documentElement.classList.contains('moving'))
      img.animate([{ opacity: 0.65, scale: 1.025 }, {}], { duration: 320, easing: 'ease-out' });
  }
  function update() {
    const tag = previous ? '32.6' : '33.0';
    $('#sun-version').textContent = 'Hall ' + hall + ' · ' + tag;
    compare.hidden = hall !== 1 && hall !== 9;
    compare.textContent = previous ? 'Return to 33.0' : 'Compare with 32.6';
    compare.setAttribute('aria-pressed', String(previous));
    picture(
      scene,
      previous ? earlier[hall] : 'images/fleet/sun-' + hall + '.webp',
      'Hall ' + hall + ' in Joe Town ' + tag,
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
    hall = Number(link.dataset.hall);
    previous = false;
    $('.sun-story p').textContent = link.dataset.story;
    $('.sun-story h2').textContent = link.querySelector('strong').textContent;
    update();
  })[0].setAttribute('aria-current', 'true');
  compare.hidden = false;
  compare.onclick = () => {
    previous = !previous;
    update();
  };
  wire('.dock-links a', (link) => {
    picture($('.dock-shot'), link.getAttribute('href'), link.textContent + ' preview in Joe Town 33.0');
    $('#dock-story').textContent = link.dataset.story;
  });
})();
