// All store links and the primary film work before enhancement.
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const track = (event, params) => window.gtag?.('event', event, params);
  const root = document.documentElement;
  const art = (file) => 'images/sunrise/' + file;
  const press = (node, on) => node.setAttribute('aria-pressed', String(on));
  const toggleIcon = (node, icon) =>
    node.querySelector('use').setAttribute('href', 'images/icons.svg#i-' + icon);
  const menu = $('#menu');
  const player = $('#player');
  const video = $('#player video');
  const mobile = matchMedia('(max-width:760px)');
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
      stop($('.mascot'));
      rotate(0);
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
      return;
    }
    music ??= new Audio('audio/village-peace-excerpt.m4a');
    music.volume = 0.32;
    music.loop = true;
    music.play().catch(() => {});
  }
  function cue(file) {
    if (!sound) return;
    const audio = new Audio('audio/sfx_' + file + '.m4a');
    audio.volume = 0.45;
    audio.play().catch(() => {});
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
  for (const dialog of [menu, player]) {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.onclick = (e) => {
      if (e.target === dialog) dialog.close();
    };
  }
  matchMedia('(max-width:980px)').addEventListener('change', () => menu.close());
  const dock = $('.dock');
  let jumping = false,
    queued = false,
    sent = false,
    last = window.scrollY,
    walked = 0;
  const actions = $('.actions'),
    closing = $('.closing');
  const panels = all('.album, .studio, .worlds, .answers');
  function position() {
    queued = false;
    root.classList.toggle('scrolled', scrollY > 32);
    dock.hidden =
      !mobile.matches ||
      actions.getBoundingClientRect().bottom > 0 ||
      closing.getBoundingClientRect().top < innerHeight ||
      innerHeight < 460 ||
      panels.some((panel) => {
        const box = panel.getBoundingClientRect();
        return box.bottom > innerHeight - 110 && box.top < innerHeight;
      });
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

  $('.versions-link').addEventListener('click', () => {
    $('#versions').open = true;
  });
  const films = {
    mac: [
      art('starflight.mp4'),
      art('mac0.webp'),
      'Starflight · Mac 24.0 · 29 seconds',
      'Fly across a star chart, then send the flock into a raid.',
    ],
    ios: [
      'images/v16/video/trailer-1280.mp4',
      'images/v16/video/trailer.poster.jpg',
      'Village tour · 16.0 footage · 36 seconds',
      'The farm grows into a streetcar city and an orbital station. A raid shows the flock in action.',
    ],
    picnic: [
      art('preview.mp4'),
      art('home.webp'),
      'Joe Town 29 · Preview · 20 seconds',
      'A look at the village and picnic in versions 29.0 and 29.1. The three Joes at the end show the game’s 3D outfits.',
    ],
  };
  function pickFilm(id) {
    const [src, poster, title, alt] = films[id];
    const link = $('.frame a');
    link.href = src;
    link.dataset.movie = id;
    link.querySelector('img').src = poster;
    link.querySelector('img').alt = alt;
    link.setAttribute('aria-label', 'Play ' + title);
    $('#caption').textContent = title;
    all('[data-film]').forEach((b) => press(b, b.dataset.film === id));
  }
  all('[data-film]').forEach((b) => (b.onclick = () => pickFilm(b.dataset.film)));
  pickFilm('mac');
  all('[data-movie]').forEach(
    (a) =>
      (a.onclick = (e) => {
        if (!player.showModal || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        const id = a.dataset.movie;
        const [src, poster, title, desc] = films[id];
        $('#film-title').textContent = title;
        $('#description').textContent = desc;
        video.poster = poster;
        video.src = src;
        player.showModal();
        syncMusic();
        video.play().catch(() => {});
        track('trailer_open', { film: id });
      }),
  );
  player.onclose = () => {
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    syncMusic();
  };

  // The preview uses 24 actual JoeRig poses in six columns and four rows.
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
  const joe = $('.mascot');
  function react(node, text) {
    const label = node.querySelector('b');
    label.textContent = text;
    label.hidden = false;
    clearTimeout(label.hideTimer);
    label.hideTimer = setTimeout(() => {
      label.hidden = true;
    }, 1600);
  }
  joe.onclick = () => {
    clearTimeout(waveTimer);
    cue('chicken_cluck');
    animate(joe, 'wave', 49);
    react(joe, 'Hi!');
    track('flock_tap', { hen: 'Joe' });
  };
  const turn = $('.turn');
  let look = 0,
    frame = 0,
    drag = null;
  updateMotion();
  if (motion)
    waveTimer = setTimeout(() => {
      if (scrollY < 120 && !document.hidden && !player.open && !menu.open) animate(joe, 'wave', 49);
    }, 2800);

  function rotate(index) {
    frame = ((index % 24) + 24) % 24;
    turn.setAttribute('aria-valuenow', frame * 15);
    turn.setAttribute('aria-valuetext', frame ? frame * 15 + ' degrees' : 'Facing forward');
    if (!frame) return stop(turn);
    sheet(turn, 'spin' + look, (image) => paint(turn, image, frame));
  }
  all('[data-look]').forEach(
    (button) =>
      (button.onclick = () => {
        look = Number(button.dataset.look);
        all('[data-look]').forEach((el) => press(el, el === button));
        $('.turn-controls p').textContent = button.title;
        $('.turn img').src = art('friend' + look + '.webp');
        rotate(0);
        cue('ui_click');
        track('flock_costume', { costume: button.title });
      }),
  );
  $('.turn-controls button:first-child').onclick = () => rotate(frame - 2);
  $('.turn-controls button:last-child').onclick = () => rotate(frame + 2);
  turn.onkeydown = (e) => {
    const next = {
      ArrowLeft: frame - 1,
      ArrowRight: frame + 1,
      ArrowUp: frame + 1,
      ArrowDown: frame - 1,
      Home: 0,
      End: 23,
    }[e.key];
    if (next == null) return;
    e.preventDefault();
    rotate(next);
  };
  turn.onpointerdown = (e) => {
    turn.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, frame };
  };
  turn.onpointermove = (e) => {
    if (!drag) return;
    const next = drag.frame + Math.round(((e.clientX - drag.x) * 24) / turn.clientWidth);
    if (next !== frame) rotate(next);
  };
  turn.onlostpointercapture = () => {
    drag = null;
  };
  $('#treat').onclick = () => {
    rotate(0);
    animate(turn, 'treat' + look, 57);
    react(turn, '♥');
    cue('tap_magic');
    track('picnic_treat', { costume: $('.turn-controls p').textContent });
  };

  const worlds = [
    ['Sunwind', 'Sunfoil Loft'],
    ['Brine Moon', 'Moonwell'],
    ['Halo Gardens', 'Ribbon Orchard'],
    ['First Chorus', 'Echo Embassy'],
    ['Pulsar Rodeo', 'Pulse Foundry'],
    ['Many Suns', 'Honeycomb Sun'],
    ['Foldspace', 'Pleat Gate'],
    ['Star Cradle', 'Nebula Nest'],
    ['Lightweave', 'Far Lens'],
    ['Second Dawn', 'World Egg'],
  ];
  const route = $('#route');
  function visit(level) {
    route.value = level;
    const [name, landmark] = worlds[level - 11];
    const label = 'Hall ' + level + ' · ' + name;
    route.setAttribute('aria-valuetext', label);
    $('.worlds label').textContent = label;
    $('.orbit img').src = art('hall' + level + '.webp');
    $('.orbit img').alt = name + ' Throne Hall';
    $('.worlds .caption').textContent = 'Stages ' + (level * 6 - 5) + '–' + level * 6 + ' · ' + landmark;
  }
  route.oninput = () => visit(+route.value);
  route.onchange = () => {
    cue('swoosh');
    track('era_tab', { era: +route.value });
  };
  all('.orbit button').forEach(
    (button, i) =>
      (button.onclick = () => {
        visit(11 + ((+route.value - 11 + (i ? 1 : 9)) % 10));
        route.onchange();
      }),
  );
})();
