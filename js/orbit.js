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

  const phone = matchMedia('(max-width: 700px)');
  const portrait = matchMedia('(max-width: 700px) and (max-aspect-ratio: 4/5)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let motion,
    sound = false,
    music,
    preference;
  try {
    preference = localStorage.getItem('jt-motion');
  } catch {}

  function updateMotion() {
    motion = preference ? preference === 'on' : !(reduced.matches || navigator.connection?.saveData);
    root.classList.toggle('moving', motion);
    toggleIcon($('#motion'), motion ? 'pause' : 'play');
    const name = motion ? 'Pause motion' : 'Play motion';
    $('#motion span').textContent = name;
    $('#motion').title = name;
    $('#motion').setAttribute('aria-label', name);
    if (!motion) {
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
    $('#sound').setAttribute('aria-label', sound ? 'Sound on' : 'Sound off');
    $('#sound b').textContent = sound ? 'on' : 'off';
    syncMusic();
    track('sound_toggle', { on: sound });
  };
  document.addEventListener('visibilitychange', syncMusic);
  for (const dialog of [player, $('#screen'), $('#arcade')]) {
    dialog.querySelector('.close').onclick = () => dialog.close();
  }
  // Browsers can preload offscreen images before stylesheets establish section heights.
  // Keep secondary artwork inert until the section approaches the viewport.
  function reveal(section) {
    const art = section.querySelector('template');
    art.replaceWith(art.content);
  }
  const backdropSections = all('.space, .closing');
  if ('IntersectionObserver' in window) {
    const backgrounds = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          backgrounds.unobserve(entry.target);
          reveal(entry.target);
        }
      },
      { rootMargin: '450px 0px' },
    );
    backdropSections.forEach((section) => backgrounds.observe(section));
  } else backdropSections.forEach(reveal);

  // Select artwork manually. Only the chosen panorama is requested.
  const scenes = [
    ['admiral', 'Sky Fleet', 'A chicken admiral looks out over airships and a floating fortress'],
    ['pilot', 'Island mail', 'A chicken pilot delivers island mail at sunset'],
    ['commander', 'Orbital command', 'A chicken commander overlooking an orbital capital'],
    ['settlement', 'First settlement', 'A lone settler looking down at a mountain village'],
    ['launch', 'First launch', 'A shuttle lifting off over the island'],
  ];
  let currentScene = 0;
  let swipeStart;
  const hero = $('.hero');
  hero.addEventListener(
    'touchstart',
    (event) => {
      swipeStart = event.touches.length === 1 && !event.target.closest('button,a') ? event.touches[0] : null;
    },
    { passive: true },
  );
  hero.addEventListener(
    'touchend',
    (event) => {
      if (!swipeStart) return;
      const { clientX, clientY } = event.changedTouches[0];
      const dx = clientX - swipeStart.clientX;
      if (Math.abs(dx) > 65 && Math.abs(dx) > 2 * Math.abs(clientY - swipeStart.clientY))
        scene(dx < 0 ? 1 : -1);
      swipeStart = null;
    },
    { passive: true },
  );
  function scene(direction) {
    currentScene = (currentScene + direction + scenes.length) % scenes.length;
    const [slug, name, alt] = scenes[currentScene];
    const path =
      (slug === 'admiral' ? 'images/fleet/' : slug === 'pilot' ? 'images/islands/' : 'images/orbit/') + slug;
    const picture = $('.scene');
    const old = motion && picture.querySelector('img').complete ? picture.cloneNode(true) : null;
    $('.departing')?.remove();
    if (old) {
      old.classList.add('departing');
      old.setAttribute('aria-hidden', 'true');
      picture.after(old);
    }
    $('.scene source').srcset = path + '-square.webp';
    $('.scene img').src = path + '.webp';
    $('.scene img').alt = 'Campaign art. ' + alt;
    if (old) {
      picture
        .querySelector('img')
        .decode()
        .catch(() => {})
        .then(() => {
          if (!old.isConnected) return;
          old
            .animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 440,
              easing: 'ease-out',
              fill: 'forwards',
            })
            .finished.then(() => old.remove());
        });
    }
    $('.scene-label b').textContent = '0' + (currentScene + 1);
    $('.scene-label span').textContent = name;
  }
  $('.back').onclick = () => scene(-1);
  $('.forward').onclick = () => scene(1);
  $('.scenes').hidden = false;
  const milestones = all('.era-links button');
  function selectHall(button) {
    for (const entry of milestones) {
      press(entry, entry === button);
      document.getElementById(entry.getAttribute('aria-controls')).hidden = entry !== button;
    }
  }
  milestones.forEach((button) => (button.onclick = () => selectHall(button)));
  selectHall(milestones[0]);
  $('.era-links').hidden = false;
  const links = all('.mast nav a[href^="#"]');
  const sections = links.map((link) => $(link.hash));
  let activeLink;

  let jumping = false,
    queued = false,
    sent = false,
    last = window.scrollY,
    walked = 0;
  function position() {
    queued = false;
    const threshold = $('.mast').offsetHeight + 12;
    const active = sections.findLastIndex((section) => section.getBoundingClientRect().top <= threshold);
    if (active !== activeLink) {
      links[activeLink]?.removeAttribute('aria-current');
      activeLink = active;
      links[active]?.setAttribute('aria-current', 'location');
    }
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

  all('.versions-link, #menu a[href="#versions"]').forEach(
    (link) =>
      (link.onclick = () => {
        menu.close();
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
  all('.bird').forEach(
    (b) =>
      (b.onclick = () => {
        track('flock_tap', { hen: b.dataset.id });
        cue('chicken_cluck');
        if (!motion) return b.classList.toggle('greet');
        animate(b, portrait.matches && b.dataset.id === '1' ? 'hello1-phone' : 'hello' + b.dataset.id, 52);
      }),
  );
  // The markup doubles as a complete no-script film catalog.
  const shelves = all('.shelf');
  const films = all('.shelf [data-movie]');
  const groups = all('.genres button');
  const playlist = $('#clip-list');
  // Native scrolling keeps vertical page gestures, pinch zoom and trackpads working.
  // The controls offer the same choices without requiring a swipe.
  const counter = document.createElement('output');
  counter.className = 'clip-count';
  $('#movie-title').after(counter);
  function pager(track, name, topics = false) {
    const slides = [...track.children];
    const controls = document.createElement('div');
    controls.className = 'pager';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', name + ' navigation');
    const readout = document.createElement(topics ? 'select' : 'div');
    if (topics) {
      readout.setAttribute('aria-label', 'Choose a guide topic');
      slides.forEach((slide, i) => {
        const label = slide.querySelector('small').textContent;
        readout.append(new Option(i + 1 + ' / ' + slides.length + '  ·  ' + label, i));
      });
      readout.onchange = () => go(readout.selectedIndex);
    } else {
      readout.className = 'filmstrip';
      slides.forEach((slide, i) => {
        const pick = document.createElement('button');
        pick.setAttribute(
          'aria-label',
          'Preview ' + (i + 1) + ': ' + slide.querySelector('strong').textContent,
        );
        pick.setAttribute('aria-controls', track.id);
        pick.onclick = () => go(i);
        const poster = slide.querySelector('img').cloneNode();
        poster.alt = '';
        poster.loading = 'lazy';
        pick.append(poster);
        readout.append(pick);
      });
    }
    function arrow(label, symbol, step) {
      const button = document.createElement('button');
      button.className = 'round';
      button.setAttribute('aria-label', label + ' ' + name);
      button.setAttribute('aria-controls', track.id);
      button.textContent = symbol;
      button.onclick = () => go(active + step);
      return button;
    }
    let active = 0;
    function go(index, animate = true) {
      const target = (index + slides.length) % slides.length;
      const smooth = motion && animate && Math.abs(target - active) === 1;
      track.scrollTo({ left: target * stride(), behavior: smooth ? 'smooth' : 'instant' });
      show(target);
    }
    function stride() {
      return slides[1].offsetLeft - slides[0].offsetLeft;
    }
    function show(index) {
      active = index;
      if (topics) {
        readout.selectedIndex = index;
        return;
      }
      slides.forEach((slide, i) => {
        slide.classList.toggle('current', i === index);
        press(readout.children[i], i === index);
      });
      if (track.hidden) return;
      counter.textContent = 'Clip ' + (index + 1) + ' / ' + slides.length;
      const pick = readout.children[index];
      readout.scrollLeft = pick.offsetLeft - (readout.clientWidth - pick.offsetWidth) / 2;
    }
    controls.append(arrow('Previous', '‹', -1), readout, arrow('Next', '›', 1));
    track.before(controls);
    track.classList.add('swipe');
    show(0);
    // A hidden genre has zero stride. Restore only once its phone layout exists again.
    const resize = new ResizeObserver(() => {
      if (phone.matches && track.clientWidth) go(active, false);
    });
    resize.observe(track);
    let pending = false;
    track.addEventListener('scroll', () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        if (!track.clientWidth || !phone.matches || !stride()) return;
        const index = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / stride())));
        if (index !== active) show(index);
      });
    });
    return { controls, go, restore: () => go(active, false) };
  }
  const movieControls = shelves.map((shelf) => pager(shelf, 'preview'));
  const guidePager = pager($('.pages'), 'topic', true);
  // Horizontal scrollers can cause the browser to fetch the entire guide at launch.
  // Keep its native links and reserve the image dimensions until the guide approaches.
  const guide = $('.pages');
  if ('IntersectionObserver' in window) {
    guide.classList.add('distant');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        guide.classList.remove('distant');
        observer.disconnect();
      },
      { rootMargin: '700px 0px' },
    );
    observer.observe(guide);
  }
  const stories = all('.pages article');
  const topicList = document.createElement('div');
  topicList.className = 'topics';
  topicList.setAttribute('role', 'group');
  topicList.setAttribute('aria-label', 'Field guide topics');
  guide.before(topicList);
  const topics = stories.map((article, i) => {
    const button = document.createElement('button');
    article.id = 'topic-' + i;
    button.textContent = article.querySelector('small').textContent;
    button.setAttribute('aria-controls', article.id);
    const snapshot = article.querySelector('.snapshot');
    snapshot.setAttribute('aria-label', 'Enlarge ' + snapshot.querySelector('img').alt);
    article.prepend(snapshot);
    article.querySelector('summary').textContent = 'How it works';
    button.onclick = () => {
      guidePager.go(i, false);
      openTopic(i);
    };
    topicList.append(button);
    return button;
  });
  function openTopic(index) {
    stories.forEach((article, i) => {
      article.hidden = !phone.matches && i !== index;
      press(topics[i], i === index);
    });
  }
  openTopic(0);
  phone.addEventListener('change', () => openTopic(Number($('#guide select').value)));
  function browse(index) {
    shelves.forEach((el, i) => {
      movieControls[i].controls.hidden = el.hidden = i !== index;
      press(groups[i], i === index);
    });
    if (phone.matches) movieControls[index].restore();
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
  let fromShelf = false;
  function playFilm(index) {
    const link = films[(index + films.length) % films.length];
    const id = link.dataset.movie;
    playlist.value = id;
    if (fromShelf) {
      const shelf = link.closest('.shelf');
      const group = shelves.indexOf(shelf);
      if (shelf.hidden) browse(group);
      movieControls[group].go([...shelf.children].indexOf(link), false);
    }
    const [target, label] =
      id === 'fox'
        ? ['fleet.html#stage-6', 'Scout the Fox King']
        : id === 'wars'
          ? ['fleet.html#wars', 'Try the war board']
          : ['confetti', 'eggdrop'].includes(id)
            ? ['village.html#newyear', 'Join the New Year’s party']
            : id === 'spot'
              ? ['friends.html', 'Explore island visits']
              : id === 'squad'
                ? ['#squad', 'Draft a squad']
                : related[shelves.indexOf(link.closest('.shelf'))];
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
    $('#play-error').hidden = true;
    $('#play-error a').href = link.href;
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
        fromShelf = phone.matches && !!a.closest('.shelf');
        playFilm(films.findIndex((link) => link.dataset.movie === a.dataset.movie));
      }),
  );
  playlist.onchange = () => playFilm(playlist.selectedIndex);
  $('#previous-film').onclick = () => playFilm(playlist.selectedIndex - 1);
  $('#next-film').onclick = () => playFilm(playlist.selectedIndex + 1);
  video.onerror = () => {
    if (player.open && video.hasAttribute('src')) $('#play-error').hidden = false;
  };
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
    if (fromShelf && phone.matches) {
      $('.shelf:not([hidden]) .current').focus({ preventScroll: true });
    }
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
        still.src = link.href;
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
  function choose(i, silent = false) {
    current = i;
    rotate(0);
    const look = looks[i];
    $('#model img').src = art('look' + i + '.webp');
    $('#model img').alt = 'Joe in ' + look.name;
    $('.backdrop').src = art(look.stage + '.webp');
    $('#look').textContent = look.name;
    $('#number').textContent = String(i + 1).padStart(2, '0') + ' / ' + looks.length;
    const group = (n) => (n < 18 ? 2 : n < 26 ? 0 : 1);
    all('.collections button').forEach((button, j) => press(button, j === group(i)));
    all('#rack button').forEach((button, j) => {
      button.hidden = group(i) !== group(j);
      if (!button.hidden && !button.firstChild) {
        const img = new Image(145, 145);
        img.loading = 'lazy';
        img.alt = button.title;
        img.src = art('thumb' + j + '.webp');
        button.append(img);
      }
      press(button, i === j);
    });
    $('#saved').textContent = '';
    if (!silent) cue('tap_magic');
  }
  looks.forEach(({ name }, i) => {
    const button = document.createElement('button');
    button.title = name;
    button.onclick = () => {
      choose(i);
      track('flock_costume', { costume: name });
    };
    press(button, !i);
    $('#rack').append(button);
  });
  $('.collections').hidden = false;
  all('.collections button').forEach((button, j) => (button.onclick = () => choose([18, 26, 0][j])));
  choose(18, true);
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
  const share = $('#share-card');
  function allowSharing() {
    try {
      share.hidden = !(
        phone.matches &&
        navigator.share &&
        navigator.canShare?.({
          files: [new File([' '], 'joe.png', { type: 'image/png' })],
        })
      );
    } catch {
      share.hidden = true;
    }
  }
  allowSharing();
  phone.addEventListener('change', allowSharing);
  $('#save').onclick = share.onclick = async (event) => {
    const sharing = event.currentTarget === share;
    $('#saved').textContent = '';
    share.disabled = true;
    const i = current,
      who = $('#who').textContent,
      no = $('#number').textContent;
    $('#save').disabled = true;
    try {
      const [scene, joe, logo] = await Promise.all(
        [looks[i].stage + '.webp', 'look' + i + '.webp', 'logo.svg'].map(async (file) => {
          const img = new Image();
          img.src = file === 'logo.svg' ? 'images/orbit/title.svg' : art(file);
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
      box(0, 0, 1000, 1250, 16, '#ff762b');
      box(12, 12, 976, 1226, 9, '#0d131b');
      c.save();
      box(40, 40, 920, 920, 8, '#0d131b');
      c.clip();
      c.drawImage(scene, 40, 40, 920, 920);
      c.drawImage(joe, 40, 92, 920, 920);
      c.restore();
      c.drawImage(logo, 64, 70, 375, 80);
      box(742, 77, 181, 63, 3, '#0d131b');
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.font = '600 36px Inter';
      c.fillText(no, 832, 120);
      c.fillStyle = '#f5f4ed';
      c.font = '700 100px Inter';
      c.fillText(who, 500, 1075, 880);
      c.fillStyle = '#ff762b';
      c.font = '600 50px Inter';
      c.fillText(looks[i].name, 500, 1148);
      c.fillStyle = '#f5f4ed';
      c.font = '600 30px Inter';
      c.fillText('gojoetown.com', 500, 1210);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG export failed');
      const file = new File([blob], 'joe-town-' + (i + 1) + '.png', { type: 'image/png' });
      if (sharing) {
        await navigator.share({ files: [file] });
        return;
      }
      const link = document.createElement('a');
      link.download = file.name;
      link.href = URL.createObjectURL(file);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      track('card_save', { outfit: i + 1 });
    } catch (error) {
      if (error.name !== 'AbortError')
        $('#saved').textContent = sharing
          ? 'Sharing is unavailable. Save the card to share it from Files.'
          : 'Couldn’t create the card. Please try again.';
    } finally {
      share.disabled = false;
      $('#save').disabled = false;
    }
  };

  // Draft only the additional spaces granted by the World Egg, independent of camp size.
  const rank = $('#rank');
  const clearSquad = $('#clear-squad');
  const recruits = all('.recruits article').map((row) => {
    const [less, more] = row.querySelectorAll('button');
    const unit = {
      less,
      more,
      cost: Number(row.querySelector('b').textContent),
      count: 0,
      label: row.querySelector('.draft span'),
    };
    less.onclick = () => {
      unit.count--;
      updateDraft();
    };
    more.onclick = () => {
      unit.count++;
      updateDraft();
    };
    row.querySelector('.draft').hidden = false;
    return unit;
  });
  function updateDraft() {
    const limit = 16 * Number(rank.value);
    const used = recruits.reduce((sum, unit) => sum + unit.count * unit.cost, 0);
    const remaining = limit - used;
    const usage = $('#usage');
    usage.textContent =
      used +
      ' / ' +
      limit +
      ' spaces' +
      (remaining < 0 ? ' · Over by ' + -remaining : remaining === 0 ? ' · Full' : '');
    $('.capacity meter').max = limit;
    $('.capacity meter').value = used;
    for (const unit of recruits) {
      unit.less.disabled = unit.count === 0;
      unit.more.disabled = remaining < unit.cost;
      unit.label.textContent = unit.count;
    }
    clearSquad.disabled = used === 0;
  }
  clearSquad.onclick = () => {
    for (const unit of recruits) unit.count = 0;
    updateDraft();
  };
  rank.onchange = updateDraft;
  $('.allocation').hidden = false;
  updateDraft();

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
    $('.atlas-link').href = 'atlas.html#hall-' + age.level;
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
    const origin = pos();
    trail.push(i);
    done = age.map[i] === 'E' && stars() === 3;
    cue(done ? 'star_fanfare' : prev < stars() ? 'tap_magic' : 'ui_click');
    draw();
    if (motion) {
      const target = cells[i],
        ship = target.querySelector('img');
      const dx = cells[origin].offsetLeft - target.offsetLeft;
      const dy = cells[origin].offsetTop - target.offsetTop;
      const jumped =
        Math.abs((origin % 6) - (i % 6)) + Math.abs(Math.floor(origin / 6) - Math.floor(i / 6)) > 1;
      ship.animate(
        jumped
          ? [
              { transform: 'scale(.1) rotate(-145deg)', opacity: 0.2 },
              { transform: 'scale(1.15)' },
              { transform: 'none' },
            ]
          : [{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.86)' }, { transform: 'none' }],
        { duration: jumped ? 340 : 180, easing: 'ease-out' },
      );
      if (stars() > prev) {
        const tally = $('#stars');
        tally.animate([{ transform: 'scale(1.25)', color: '#fff' }, {}], {
          duration: 420,
          easing: 'ease-out',
        });
      }
    }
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
  const requestedHall = new URLSearchParams(location.search).get('hall');
  if (ages.some((a) => String(a.level) === requestedHall)) route.value = requestedHall;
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

  // Use the actual board in the dialog, retaining the route, score and undo stack.
  const arcade = $('#arcade');
  for (const opener of all('.expand')) {
    if (!arcade.showModal) break;
    const game = opener.nextElementSibling;
    if (game.hidden) continue;
    const flight = game === $('.console');
    opener.hidden = false;
    opener.onclick = () => {
      const slots = [];
      for (const node of flight ? [route, game] : [game]) {
        const space = document.createElement('div');
        space.style.height = node.offsetHeight + 'px';
        space.style.order = getComputedStyle(node).order;
        node.replaceWith(space);
        slots.push([space, node]);
        arcade.append(node);
      }
      $('#arcade-title').textContent = flight ? 'Starflight' : 'Lantern Roads';
      arcade.classList.toggle('flight', flight);
      arcade.onclose = () => {
        for (const [space, node] of slots) space.replaceWith(node);
        opener.focus({ preventScroll: true });
      };
      arcade.showModal();
    };
  }
})();
