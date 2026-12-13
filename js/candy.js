// All store links and the primary film work before enhancement.
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const track = (event, params) => window.gtag?.('event', event, params);
  const root = document.documentElement;
  const art = (file) => 'images/candy/' + file;
  const press = (node, on) => node.setAttribute('aria-pressed', String(on));
  const toggleIcon = (node, icon) =>
    node.querySelector('use').setAttribute('href', 'images/icons.svg#i-' + icon);
  const menu = $('#menu');
  const player = $('#player');
  const video = $('#player video');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let motion,
    sound = false,
    music,
    preference,
    waveTimer;
  try {
    preference = localStorage.getItem('jt-motion');
  } catch {}

  function updateMotion() {
    motion = preference ? preference === 'on' : !(reduced.matches || navigator.connection?.saveData);
    root.classList.toggle('moving', motion);
    toggleIcon($('#motion'), motion ? 'pause' : 'play');
    const name = motion ? 'Pause motion' : 'Play motion';
    $('#motion').title = name;
    $('#motion').setAttribute('aria-label', name);
    if (!motion) {
      clearTimeout(waveTimer);
      all('.bird').forEach(stop);
    }
  }
  $('#motion').onclick = () => {
    preference = motion ? 'off' : 'on';
    try {
      localStorage.setItem('jt-motion', preference);
    } catch {}
    updateMotion();
  };
  reduced.addEventListener('change', updateMotion);

  function syncMusic() {
    if (!sound || player.open || document.hidden) {
      music?.pause();
      stopEffects();
      return;
    }
    music ??= new Audio('audio/village-peace-excerpt.m4a');
    music.volume = 0.32;
    music.loop = true;
    music.play().catch(() => {});
  }
  const effects = new Set();
  function stopEffects() {
    for (const sound of effects) sound.pause();
    effects.clear();
  }
  function cue(file) {
    if (!sound) return;
    const audio = new Audio('audio/sfx_' + file + '.m4a');
    audio.volume = 0.45;
    effects.add(audio);
    audio.onended = () => effects.delete(audio);
    audio.play().catch(() => effects.delete(audio));
  }
  $('#sound').onclick = () => {
    sound = !sound;
    press($('#sound'), sound);
    toggleIcon($('#sound'), sound ? 'sound-on' : 'sound-off');
    syncMusic();
    track('sound_toggle', { on: sound });
  };
  document.addEventListener('visibilitychange', syncMusic);
  $('#menu nav').replaceChildren(...all('.mast nav a').map((el) => el.cloneNode(true)));
  $('.menu').onclick = () => menu.showModal();
  all('#menu a').forEach((a) => (a.onclick = () => menu.close()));
  for (const dialog of [menu, player, $('#screen')]) {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.onclick = (e) => {
      if (e.target === dialog) dialog.close();
    };
  }
  matchMedia('(max-width:980px)').addEventListener('change', () => menu.close());

  let jumping = false,
    queued = false,
    sent = false,
    last = window.scrollY,
    walked = 0;
  function position() {
    queued = false;
    root.classList.toggle('scrolled', scrollY > 65);
    // A single anchor jump must not count as reading the whole page.
    const delta = scrollY - last;
    if (!jumping && delta > 0 && delta <= innerHeight) walked += delta;
    last = scrollY;
    if (
      !jumping &&
      !sent &&
      walked > root.scrollHeight * 0.65 &&
      scrollY + innerHeight >= root.scrollHeight * 0.9
    ) {
      track('scroll', { percent_scrolled: 90 });
      sent = true;
    }
  }
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('a[href^="#"]')) jumping = true;
    },
    true,
  );
  for (const event of ['wheel', 'touchmove', 'keydown', 'pointerdown']) {
    addEventListener(
      event,
      () => {
        jumping = false;
      },
      { passive: true },
    );
  }
  addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(position);
      }
    },
    { passive: true },
  );
  addEventListener('resize', position);
  position();
  all('[data-store]').forEach(
    (a) => (a.onclick = () => track('app_store_click', { placement: a.dataset.store, link_url: a.href })),
  );
  // Retain links shared before the new homepage.
  function oldLinks() {
    const id = location.hash.slice(1);
    if (!id || document.getElementById(id)) return;
    if (['updates', 'devices'].includes(id)) location.replace('#versions');
    else if (
      [
        'raid',
        'pond',
        'heroes',
        'hours',
        'eras',
        'legends',
        'hall',
        'gate',
        'lucky',
        'next',
        'modes',
        'practice',
      ].includes(id)
    )
      location.replace('playground.html#' + id);
  }
  addEventListener('hashchange', oldLinks);
  oldLinks();

  all('.versions-link').forEach(
    (link) =>
      (link.onclick = () => {
        $('#versions').open = true;
      }),
  );
  const sheets = new Map();
  const runs = new WeakMap();
  function stop(node) {
    runs.delete(node);
    node.querySelector('img').style.opacity = '';
    node.querySelector('span').style.backgroundImage = '';
  }
  function paint(node, image, i) {
    const frame = node.querySelector('span');
    frame.style.backgroundImage = 'url("' + image.src + '")';
    frame.style.backgroundPosition = (i % 6) * 20 + '% ' + (Math.floor(i / 6) * 100) / 3 + '%';
    node.querySelector('img').style.opacity = '0';
  }
  async function sheet(node, file, draw) {
    const token = {};
    runs.set(node, token);
    const live = () => runs.get(node) === token;
    if (!sheets.has(file)) {
      if (sheets.size >= 3) sheets.delete(sheets.keys().next().value);
      const image = new Image();
      image.src = art(file + '.webp');
      sheets.set(
        file,
        image.decode().then(() => image),
      );
    }
    try {
      const image = await sheets.get(file);
      if (live()) draw(image, live);
    } catch {
      sheets.delete(file);
      if (live()) stop(node);
    }
  }
  function animate(node, file, ms) {
    if (!motion) return;
    sheet(node, file, (image, live) => {
      const start = performance.now();
      const step = (now) => {
        if (!live()) return;
        const i = Math.max(0, Math.floor((now - start) / ms));
        if (i >= 24 || document.hidden || player.open) return stop(node);
        paint(node, image, i);
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  updateMotion();
  $('#night').onclick = () => press($('#night'), root.classList.toggle('dark'));
  all('.bird').forEach(
    (b) =>
      (b.onclick = () => {
        clearTimeout(waveTimer);
        track('flock_tap', { hen: b.dataset.id });
        if (!motion) {
          b.classList.toggle('greet');
          return;
        }
        b.classList.remove('greet');
        cue('chicken_cluck');
        animate(b, 'hello' + b.dataset.id, 52);
      }),
  );
  if (motion)
    waveTimer = setTimeout(() => {
      if (!scrollY && !player.open && !document.hidden) animate($('.bird1'), 'hello1', 52);
    }, 2400);
  // The HTML is also the no-script catalog. Only the chosen film gets a video source.
  const shelves = all('.shelf');
  const films = all('.shelf [data-movie]');
  const groups = all('.genres button');
  const playlist = $('#clip-list');
  function browse(index) {
    shelves.forEach((el, i) => {
      el.hidden = i !== index;
      press(groups[i], i === index);
    });
  }
  shelves.forEach((el, i) => {
    groups[i].onclick = () => browse(i);
    const group = document.createElement('optgroup');
    group.label = el.getAttribute('aria-label');
    for (const link of el.querySelectorAll('[data-movie]')) {
      group.append(new Option(link.querySelector('strong').textContent, link.dataset.movie));
    }
    playlist.append(group);
  });
  browse(0);
  $('.genres').hidden = false;
  const related = [
    ['#guide', 'Explore the village guide'],
    ['playground.html#eras', 'Explore the three ages'],
    ['#flock', 'Try the Tailor'],
    ['playground.html#practice', 'See a practice raid'],
    ['#starflight', 'Play Starflight'],
  ];
  $('#try-it').onclick = () => player.close();
  function playFilm(index) {
    const link = films[(index + films.length) % films.length];
    const id = link.dataset.movie;
    playlist.value = id;
    const [target, label] = related[shelves.indexOf(link.closest('.shelf'))];
    $('#try-it').href = target;
    $('#try-it').textContent = label + ' →';
    $('#film-title').textContent = link.querySelector('strong').textContent;
    $('#film-meta').textContent = link.querySelector('small').textContent;
    $('#description').textContent = link.querySelector('.synopsis span').textContent;
    if (!player.open) {
      video.muted = !sound;
      player.showModal();
      syncMusic();
    }
    video.poster = link.querySelector('img').src;
    video.src = link.href;
    video.play().catch(() => {});
    track('trailer_open', { film: id });
  }
  all('[data-movie]').forEach(
    (a) =>
      (a.onclick = (e) => {
        if (!player.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        playFilm(films.findIndex((link) => link.dataset.movie === a.dataset.movie));
      }),
  );
  playlist.onchange = () => playFilm(playlist.selectedIndex);
  $('#previous-film').onclick = () => playFilm(playlist.selectedIndex - 1);
  $('#next-film').onclick = () => playFilm(playlist.selectedIndex + 1);
  video.onended = () => {
    if (player.open && $('#continuous').checked && playlist.selectedIndex < films.length - 1)
      playFilm(playlist.selectedIndex + 1);
  };
  player.onclose = () => {
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    $('#continuous').checked = false;
    syncMusic();
  };

  const screenDialog = $('#screen');
  all('.snapshot').forEach(
    (link) =>
      (link.onclick = (e) => {
        if (!screenDialog.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        $('#screen-title').textContent = link.closest('article').querySelector('small').textContent;
        const still = link.querySelector('img').cloneNode();
        still.loading = 'eager';
        $('#screen img')?.remove();
        $('#screen a').prepend(still);
        $('#screen a').href = link.href;
        screenDialog.showModal();
      }),
  );
  const { looks, ages } = window.catalog;
  const model = $('#model'),
    nameField = $('#name');
  let current = 0,
    angle = 0,
    drag;
  function rotate(frame) {
    angle = ((frame % 24) + 24) % 24;
    model.setAttribute('aria-valuenow', angle * 15);
    if (!angle) return stop(model);
    sheet(model, 'turn' + current, (img) => paint(model, img, angle));
  }
  function choose(i) {
    current = i;
    rotate(0);
    const look = looks[i];
    $('#model img').src = art('look' + i + '.webp');
    $('#model img').alt = 'Joe in ' + look.name;
    $('.backdrop').src = art(look.stage + '.webp');
    $('#look').textContent = look.name;
    $('#number').textContent = String(i + 1).padStart(2, '0') + ' / 18';
    all('#rack button').forEach((button, j) => press(button, i === j));
    $('#saved').textContent = '';
    cue('tap_magic');
  }
  looks.forEach(({ name }, i) => {
    const button = document.createElement('button'),
      img = new Image(145, 145);
    button.title = name;
    img.loading = 'lazy';
    img.alt = name;
    img.src = art('thumb' + i + '.webp');
    button.append(img);
    button.onclick = () => {
      choose(i);
      track('flock_costume', { costume: name });
    };
    press(button, !i);
    $('#rack').append(button);
  });
  $('.prev').onclick = () => rotate(angle - 1);
  $('.next').onclick = () => rotate(angle + 1);
  model.onkeydown = (e) => {
    const next = { ArrowLeft: angle - 1, ArrowRight: angle + 1, Home: 0, End: 23 }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      rotate(next);
    }
  };
  model.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    model.setPointerCapture(e.pointerId);
    drag = { start: e.clientX, from: angle };
  };
  model.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return;
    const frame = drag.from + Math.round(((e.clientX - drag.start) * 24) / model.clientWidth);
    if (((frame % 24) + 24) % 24 !== angle) rotate(frame);
  };
  model.onlostpointercapture = () => (drag = null);
  nameField.oninput = () => {
    $('#who').textContent = nameField.value.trim() || 'Joe';
    $('#who').classList.toggle('long', nameField.value.length > 12);
    $('#saved').textContent = '';
  };
  const friends = [
    'John',
    'Brandon',
    'Matt',
    'Alex',
    'Michael',
    'Max',
    'Dawson',
    'Oliver',
    'Barrett',
    'Jacob',
    'Will',
    'Jack',
    'McTavish',
    'Enzo',
  ];
  let remaining = [];
  $('#shuffle').onclick = () => {
    if (!remaining.length) remaining = friends.slice();
    nameField.value = remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0];
    nameField.oninput();
    choose((current + 1 + Math.floor(Math.random() * (looks.length - 1))) % looks.length);
  };
  // Render locally from full-resolution poses. Never include the name in telemetry or URLs.
  $('#save').onclick = async () => {
    const i = current,
      who = $('#who').textContent,
      no = $('#number').textContent;
    $('#save').disabled = true;
    try {
      const [scene, joe, logo] = await Promise.all(
        [looks[i].stage + '.webp', 'look' + i + '.webp', 'logo.svg'].map(async (file) => {
          const img = new Image();
          img.src = art(file);
          await img.decode();
          return img;
        }),
      );
      await document.fonts.ready;
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1250;
      const c = canvas.getContext('2d');
      function box(x, y, w, h, r, color) {
        c.fillStyle = color;
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        c.fill();
      }
      box(0, 0, 1000, 1250, 75, '#192450');
      box(12, 12, 976, 1226, 64, '#fff9e9');
      c.save();
      box(40, 40, 920, 920, 44, '#a0e4ff');
      c.clip();
      c.drawImage(scene, 40, 40, 920, 920);
      c.drawImage(joe, 40, 92, 920, 920);
      c.restore();
      c.drawImage(logo, 64, 70, 375, 97);
      box(742, 77, 181, 63, 29, '#192450');
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.font = '600 36px Fredoka';
      c.fillText(no, 832, 120);
      c.fillStyle = '#192450';
      c.font = '700 100px Fredoka';
      c.fillText(who, 500, 1075, 880);
      c.fillStyle = '#a13751';
      c.font = '600 50px Fredoka';
      c.fillText(looks[i].name, 500, 1148);
      c.fillStyle = '#192450';
      c.font = '600 30px Fredoka';
      c.fillText('gojoetown.com', 500, 1210);
      const link = document.createElement('a');
      link.download = 'joe-town-' + (i + 1) + '.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      track('card_save', { outfit: i + 1 });
    } catch {
      $('#saved').textContent = 'Couldn’t create the card. Please try again.';
    } finally {
      $('#save').disabled = false;
    }
  };

  // Starflight mirrors GameCore’s move, portal, fuel and star rules.
  const route = $('#route'),
    board = $('#board'),
    dock = $('#dock');
  const records = ages.map(() => 0);
  let age, trail, done;
  const cells = Array.from({ length: 30 }, (_, i) => {
    const cell = document.createElement('button');
    cell.onclick = () => move(i);
    board.append(cell);
    return cell;
  });
  ages.forEach((a) => route.add(new Option(a.level + ' · ' + a.name, a.level)));
  // Each chapter has six stages and one landmark, in the order used by the flight chart.
  const landmarks = [
    'Sunfoil Loft · 10% faster training',
    'Moonwell · 15% more corn',
    'Ribbon Orchard · 12 more army spaces',
    'Echo Embassy · 6 more reinforcement spaces',
    'Pulse Foundry · 5% faster builds',
    'Honeycomb Sun · 15% more gold',
    'Pleat Gate · 1 more spell space',
    'Nebula Nest · 20% more relics',
    'Far Lens · 4% more raid loot',
    'World Egg · 16 more army spaces',
  ];
  function start() {
    age = ages[route.selectedIndex];
    $('#log').textContent = age.story;
    const end = age.level * 6;
    $('#landmark').textContent =
      'Stages ' + (end - 5) + '–' + end + ' · ' + landmarks[route.selectedIndex] + ' per rank.';
    $('.planet img').src = art('hall' + age.level + '.webp');
    trail = [0];
    done = false;
    draw();
  }
  const fuel = () => age.fuel + 1 - trail.length;
  const stars = () => [...new Set(trail)].filter((i) => age.map[i] === '*').length;
  const pos = () => trail.at(-1);
  function valid(i) {
    const p = pos();
    return (
      !done &&
      fuel() > 0 &&
      i >= 0 &&
      i < 30 &&
      age.map[i] !== '#' &&
      Math.abs((i % 6) - (p % 6)) + Math.abs(Math.floor(i / 6) - Math.floor(p / 6)) === 1
    );
  }
  function celebrate() {
    track('flight_dock', { hall: age.level, stars: stars() });
    if (!motion) return;
    for (let i = 0; i < 14; i++) {
      const star = document.createElement('img');
      star.src = art('result_star_gold.webp');
      star.alt = '';
      star.className = 'burst';
      board.append(star);
      const angle = (i * Math.PI) / 7;
      const offset = board.clientWidth * (i % 2 ? 0.36 : 0.52);
      const run = star.animate(
        [
          { transform: 'scale(.2)', opacity: 1 },
          {
            transform:
              'translate(' +
              offset * Math.cos(angle) +
              'px,' +
              offset * Math.sin(angle) +
              'px) rotate(155deg) scale(1.4)',
            opacity: 0,
          },
        ],
        { duration: 720, easing: 'ease-out' },
      );
      run.onfinish = () => star.remove();
    }
  }
  function move(i) {
    if (!valid(i)) return;
    if (age.map[i] === 'O') i = age.map.indexOf('O') === i ? age.map.lastIndexOf('O') : age.map.indexOf('O');
    const prev = stars();
    trail.push(i);
    done = age.map[i] === 'E' && stars() === 3;
    cue(done ? 'star_fanfare' : prev < stars() ? 'tap_magic' : 'ui_click');
    draw();
    if (done) celebrate();
  }
  function draw() {
    const count = stars(),
      exit = age.map[pos()] === 'E',
      canDock = exit && count > 0;
    if (done) {
      const index = route.selectedIndex;
      records[index] = Math.max(records[index], count);
      route.options[index].textContent = age.level + ' · ' + age.name + '  ' + '★'.repeat(records[index]);
    }
    const total = records.reduce((sum, n) => sum + n, 0);
    $('#best').textContent =
      total === 30
        ? 'Perfect flight! All 30 stars collected.'
        : 'Flight log · ' + total + ' of 30 stars banked';
    $('#fuel').textContent = 'Fuel ' + fuel() + ' / ' + age.fuel;
    $('#stars').textContent = '★ ' + count + ' / 3';
    cells.forEach((cell, i) => {
      const code = age.map[i],
        ship = i === pos(),
        visited = trail.includes(i),
        star = code === '*' && !visited;
      const kind = ship
        ? 'ship'
        : star
          ? 'star'
          : { '#': 'stone', E: 'flag', O: 'portal' }[code] || (visited ? 'visited' : 'empty');
      cell.className = kind;
      cell.setAttribute(
        'aria-label',
        kind + ', row ' + (1 + Math.floor(i / 6)) + ', column ' + ((i % 6) + 1),
      );
      cell.setAttribute('aria-disabled', !valid(i));
      cell.tabIndex = ship || valid(i) ? 0 : -1;
      cell.textContent = kind === 'flag' ? '⚑' : kind === 'visited' ? '·' : '';
      if (ship || star) {
        const img = new Image();
        img.alt = '';
        img.src = art(ship ? 'district_shuttle.webp' : 'result_star_gold.webp');
        cell.append(img);
      }
    });
    $('#undo').disabled = trail.length === 1;
    dock.disabled = !canDock;
    dock.textContent = done ? (route.selectedIndex === 9 ? 'First route' : 'Next →') : 'Dock';
    $('#status').textContent = done
      ? 'Docked at ' + age.name + ' with ' + count + (count === 1 ? ' star!' : ' stars!')
      : canDock
        ? 'Dock now or keep hunting for stars.'
        : !fuel()
          ? 'Out of fuel. Undo a move or reset.'
          : exit
            ? 'Collect a star before docking.'
            : age.map.includes('O')
              ? 'Pink portals jump across the map.'
              : 'Each move costs one fuel.';
  }
  board.onkeydown = (e) => {
    const delta = { ArrowUp: -6, ArrowDown: 6, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!delta) return;
    e.preventDefault();
    move(pos() + delta);
    cells[pos()].focus({ preventScroll: true });
  };
  $('#undo').onclick = () => {
    if (trail.length > 1) trail.pop();
    done = false;
    draw();
  };
  $('#restart').onclick = start;
  route.onchange = () => {
    start();
    track('era_tab', { era: age.level });
  };
  dock.onclick = () => {
    if (done) {
      route.selectedIndex = (route.selectedIndex + 1) % ages.length;
      start();
      cells[0].focus({ preventScroll: true });
    } else {
      done = true;
      cue('star_fanfare');
      draw();
      celebrate();
    }
  };
  start();
  // Lantern Roads: the first four layouts are exported from LanternMap.
  // Ports are four bits in clockwise order, starting at north.
  function mountRoads(maps) {
    let stage = 0,
      map,
      tiles,
      history,
      pieces;
    const delta = [-4, 1, 4, -1];
    const edges = ['north', 'east', 'south', 'west'];
    const ports = (mask) => edges.filter((_, dir) => mask & (1 << dir));
    const turn = (mask, times) => ((mask << times) | (mask >> (4 - times))) & 15;
    function light() {
      const linked = new Set([map.source]);
      for (const at of linked) {
        delta.forEach((offset, d) => {
          if ((d === 1 && at % 4 === 3) || (d === 3 && at % 4 === 0)) return;
          const next = at + offset;
          if (tiles[at] & (1 << d) && tiles[next] & (1 << ((d + 2) % 4))) linked.add(next);
        });
      }
      const count = map.houses.filter((i) => linked.has(i)).length;
      const won = count === map.houses.length;
      pieces.forEach((piece, i) => {
        const mask = tiles[i];
        if (!mask) return;
        const lit = linked.has(i);
        piece.classList.toggle('lit', lit);
        const role =
          i === map.source
            ? 'Lantern'
            : map.houses.includes(i)
              ? 'House'
              : map.fixed.includes(i)
                ? 'Fixed road'
                : 'Turn road';
        piece.setAttribute(
          'aria-label',
          role +
            ', row ' +
            (Math.floor(i / 4) + 1) +
            ', column ' +
            ((i % 4) + 1) +
            ', ' +
            ports(mask).join(' and ') +
            (lit ? ', lit' : ', dark'),
        );
        piece.querySelectorAll('i').forEach((arm, d) => (arm.hidden = !(mask & (1 << d))));
      });
      $('#lights').textContent =
        map.title +
        ' · ' +
        (won ? 'All lit!' : count + ' / ' + map.houses.length + ' lit') +
        ' · ' +
        history.length +
        (history.length === 1 ? ' turn' : ' turns');
      $('#advance').disabled = !won;
      $('#advance').textContent = stage === maps.length - 1 ? 'Again' : 'Next →';
      $('#rewind').disabled = !history.length;
      return won;
    }
    function loadStage(index) {
      stage = index;
      map = maps[stage];
      tiles = map.tiles.slice();
      history = [];
      pieces = tiles.map((mask, i) => {
        const fixed = !mask || map.fixed.includes(i);
        const piece = document.createElement(fixed ? 'span' : 'button');
        if (mask) {
          if (fixed) piece.setAttribute('role', 'img');
          for (let d = 0; d < 4; d++) piece.append(document.createElement('i'));
        }
        const src =
          i === map.source
            ? 'tour/lamp.webp'
            : map.houses.includes(i)
              ? 'v16/art/bldg_builder_hut.webp'
              : !mask
                ? i % 3 === 0
                  ? 'tour/tree.webp'
                  : 'tour/flowers.webp'
                : null;
        if (src) {
          const img = new Image(120, 120);
          img.alt = '';
          img.loading = 'lazy';
          img.src = 'images/' + src;
          piece.append(img);
        }
        if (!fixed)
          piece.onclick = () => {
            tiles[i] = turn(tiles[i], 1);
            history.push(i);
            cue(light() ? 'star_fanfare' : 'ui_click');
          };
        return piece;
      });
      $('#lanes').replaceChildren(...pieces);
      light();
    }
    $('#rewind').onclick = () => {
      if (!history.length) return;
      const i = history.pop();
      tiles[i] = turn(tiles[i], 3);
      light();
    };
    $('#advance').onclick = () => {
      loadStage((stage + 1) % maps.length);
      $('#lanes button').focus({ preventScroll: true });
    };
    $('#restore').onclick = () => loadStage(stage);
    loadStage(0);
    $('#lantern').hidden = false;
  }
  if (window.roads) mountRoads(window.roads);
})();
