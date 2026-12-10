/* Joe Town 11 site — progressive enhancement only.
   Every section is readable without this file: posters stand in for footage,
   lists stand in for interactions, and nothing makes a sound unless asked. */
(() => {
  'use strict';

  const doc = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const motionOn = () => !doc.classList.contains('motion-off');
  const rand = (a, b) => a + Math.random() * (b - a);

  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  /* Sound: off by default, never autoplays, only game audio ------------- */
  const Sound = (() => {
    const toggle = $('[data-sound-toggle]');
    const label = toggle && $('.sound-label', toggle);
    const beds = {
      village: { src: 'audio/village-peace-excerpt.m4a', volume: 0.42 },
      raid: { src: 'audio/battle-theme-excerpt.m4a', volume: 0.36 }
    };
    const cache = {};
    let on = false;
    let current = null;
    let held = false;
    const visible = new Set();

    const fade = (audio, to, ms, done) => {
      const from = audio.volume;
      const start = performance.now();
      const step = now => {
        const t = Math.min(1, (now - start) / ms);
        audio.volume = from + (to - from) * t;
        if (t < 1) requestAnimationFrame(step); else if (done) done();
      };
      requestAnimationFrame(step);
    };
    const bedAudio = name => {
      const bed = beds[name];
      if (!bed.audio) {
        bed.audio = new Audio(bed.src);
        bed.audio.loop = true;
        bed.audio.preload = 'auto';
        bed.audio.volume = 0;
      }
      return bed.audio;
    };
    const chooseBed = () => {
      const names = new Set(Array.from(visible, el => el.dataset.bed));
      const want = !on || held ? null : names.has('raid') ? 'raid' : names.has('village') ? 'village' : null;
      if (want === current) return;
      if (current) { const old = bedAudio(current); fade(old, 0, 700, () => old.pause()); }
      current = want;
      if (want) {
        const audio = bedAudio(want);
        const play = audio.play();
        if (play) play.catch(() => {});
        fade(audio, beds[want].volume, 900);
      }
    };
    const setOn = value => {
      on = value;
      if (toggle) {
        toggle.setAttribute('aria-pressed', String(on));
        if (label) label.textContent = on ? 'Sound on' : 'Sound off';
      }
      if (!on && current) { const old = bedAudio(current); fade(old, 0, 300, () => old.pause()); current = null; }
      chooseBed();
    };
    if (toggle) {
      toggle.addEventListener('click', () => {
        setOn(!on);
        if (on) play('tap_magic', 0.5);
        track('sound_toggle', { on });
      });
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
        chooseBed();
      }, { threshold: 0.3 });
      $$('[data-bed]').forEach(el => io.observe(el));
    }
    document.addEventListener('visibilitychange', () => {
      if (!current) return;
      const audio = bedAudio(current);
      if (document.hidden) audio.pause(); else { const p = audio.play(); if (p) p.catch(() => {}); }
    });
    function play(name, volume) {
      if (!on || !name) return;
      if (!cache[name]) { cache[name] = new Audio(`audio/sfx_${name}.m4a`); cache[name].preload = 'auto'; }
      const voice = cache[name].cloneNode();
      voice.volume = volume == null ? 0.55 : volume;
      const p = voice.play();
      if (p) p.catch(() => {});
    }
    // hold(true) quiets the music bed while something with its own soundtrack plays.
    return { play, isOn: () => on, hold: value => { held = value; chooseBed(); } };
  })();

  /* Effects: the game's own fx sprites, frame by frame ------------------ */
  const FX = {
    boom: ['fx_boom_0', 'fx_boom_1', 'fx_boom_2', 'fx_boom_3'],
    dust: ['fx_dust_0', 'fx_dust_1', 'fx_dust_2'],
    firework: ['fx_firework_0', 'fx_firework_1'],
    shock: ['fx_shock_0', 'fx_shock_1'],
    ice: ['vfx_ice_crystal']
  };
  const fxSrc = name => `images/v11/art/${name}.webp`;
  const warmed = new Set();
  const warmFx = kind => {
    if (warmed.has(kind)) return;
    warmed.add(kind);
    FX[kind].forEach(n => { const img = new Image(); img.src = fxSrc(n); });
  };
  function burst(host, kind, opts = {}) {
    if (!motionOn() || !FX[kind]) return;
    warmFx(kind);
    const frames = FX[kind];
    const img = document.createElement('img');
    img.className = 'fx';
    img.alt = '';
    img.decoding = 'async';
    img.src = fxSrc(frames[0]);
    img.style.setProperty('--fx-size', opts.size || '120px');
    img.style.setProperty('--fx-x', opts.x || '50%');
    img.style.setProperty('--fx-y', opts.y || '50%');
    img.style.opacity = '0';
    host.appendChild(img);
    const frameMs = opts.frameMs || 90;
    const total = Math.max(frames.length * frameMs, opts.hold || 0, 520) + 160;
    const run = () => {
      img.style.opacity = '';
      frames.forEach((n, i) => { if (i) window.setTimeout(() => { img.src = fxSrc(n); }, i * frameMs); });
      img.animate(
        [{ opacity: 0.2, scale: 0.6 }, { opacity: 1, scale: 1, offset: 0.18 }, { opacity: 1, scale: 1.08, offset: 0.7 }, { opacity: 0, scale: 1.18 }],
        { duration: total, easing: 'ease-out' }
      ).onfinish = () => img.remove();
    };
    if (img.complete) run();
    else (img.decode ? img.decode() : Promise.resolve()).then(run, () => img.remove());
  }
  // The effect sprites are small (about 150 KB in all): fetch them once the page is idle.
  if (!saveData) {
    const warmAll = () => Object.keys(FX).forEach(warmFx);
    window.addEventListener('load', () => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(warmAll, { timeout: 5000 });
      else window.setTimeout(warmAll, 3000);
    });
  }

  /* Coin burst on the App Store buttons ---------------------------------- */
  let lastCoins = 0;
  function coins(button, count) {
    if (!motionOn()) return;
    const now = performance.now();
    if (now - lastCoins < 600) return;
    lastCoins = now;
    for (let i = 0; i < count; i++) {
      const coin = document.createElement('img');
      coin.className = 'coin';
      coin.alt = '';
      coin.src = 'images/v11/art/icon_currency_gold.webp';
      button.appendChild(coin);
      const angle = rand(-Math.PI * 0.95, -Math.PI * 0.05);
      const dist = rand(60, 120);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      coin.animate(
        [
          { transform: 'translate(0, 0) scale(0.3) rotate(0deg)', opacity: 0 },
          { transform: `translate(${dx * 0.6}px, ${dy * 0.8}px) scale(1) rotate(${rand(-120, 120)}deg)`, opacity: 1, offset: 0.45 },
          { transform: `translate(${dx}px, ${dy + 40}px) scale(0.8) rotate(${rand(-240, 240)}deg)`, opacity: 0 }
        ],
        { duration: rand(700, 950), easing: 'cubic-bezier(.2,.7,.4,1)', delay: i * 30 }
      ).onfinish = () => coin.remove();
    }
  }
  $$('[data-store-link]').forEach(link => {
    if (link.classList.contains('btn-gold')) {
      link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') coins(link, 6); });
    }
    link.addEventListener('click', () => {
      if (link.classList.contains('btn-gold')) { lastCoins = 0; coins(link, 9); }
      Sound.play('star_fanfare', 0.45);
      track('app_store_click', { link_url: link.href, placement: link.dataset.storeLink });
    });
  });

  /* Navigation disclosure ------------------------------------------------ */
  const navToggle = $('.nav-toggle');
  const navLinks = document.getElementById('nav-links');
  if (navToggle && navLinks) {
    const setNav = open => {
      navToggle.setAttribute('aria-expanded', String(open));
      navLinks.classList.toggle('is-open', open);
    };
    navToggle.addEventListener('click', () => setNav(navToggle.getAttribute('aria-expanded') !== 'true'));
    navLinks.addEventListener('click', event => { if (event.target.closest('a')) setNav(false); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setNav(false);
        navToggle.focus();
      }
    });
    window.matchMedia('(min-width: 821px)').addEventListener('change', event => { if (event.matches) setNav(false); });
  }

  /* Footage: play only what is on screen, wanted and allowed ------------- */
  const clips = $$('video.clip');
  const inView = new WeakMap();
  const clipWanted = video => {
    if (!motionOn() || !inView.get(video)) return false;
    if (document.querySelector('dialog[open]')) return false;
    if (video.closest('[hidden]')) return false;
    const shot = video.closest('[data-light-shot]');
    if (shot && !shot.classList.contains('is-active')) return false;
    const panel = video.closest('.biome-panel');
    if (panel && panel.classList.contains('is-done')) return false;
    return true;
  };
  const syncClip = video => {
    if (clipWanted(video)) {
      if (video.preload === 'none') video.preload = 'auto';
      const p = video.play();
      if (p) p.catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  };
  const syncClips = () => clips.forEach(syncClip);
  clips.forEach(video => {
    video.muted = true;
    video.addEventListener('playing', () => video.classList.add('is-live'));
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { inView.set(e.target, e.isIntersecting); syncClip(e.target); });
    }, { rootMargin: '120px 0px' });
    clips.forEach(video => io.observe(video));
  }

  /* Battle captions and replay ------------------------------------------ */
  $$('.biome-panel').forEach(panel => {
    const video = $('video.clip', panel);
    const beats = $$('.beats li', panel);
    if (!video || !beats.length) return;
    const times = beats.map(li => parseFloat(li.dataset.t) || 0);
    let active = -1;
    const show = index => {
      if (index === active) return;
      active = index;
      beats.forEach((li, i) => li.classList.toggle('is-on', i === index));
    };
    video.addEventListener('timeupdate', () => {
      let index = 0;
      times.forEach((t, i) => { if (video.currentTime >= t) index = i; });
      show(index);
    });
    video.addEventListener('playing', () => { if (active < 0) show(0); });
    video.addEventListener('ended', () => {
      panel.classList.add('is-done');
      Sound.play('star_fanfare', 0.35);
      window.setTimeout(() => {
        panel.classList.remove('is-done');
        video.currentTime = 0;
        show(0);
        syncClip(video);
      }, 1900);
    });
  });

  /* Radio groups (lighting and hero skins) --------------------------------- */
  function radioGroup(group, onSelect) {
    const radios = $$('[role="radio"]', group);
    const select = (radio, focus) => {
      radios.forEach(r => {
        const on = r === radio;
        r.setAttribute('aria-checked', String(on));
        r.tabIndex = on ? 0 : -1;
      });
      if (focus) radio.focus();
      onSelect(radio);
    };
    radios.forEach((radio, index) => {
      radio.tabIndex = radio.getAttribute('aria-checked') === 'true' ? 0 : -1;
      radio.addEventListener('click', () => select(radio, false));
      radio.addEventListener('keydown', event => {
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = radios[(index + 1) % radios.length];
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = radios[(index - 1 + radios.length) % radios.length];
        if (event.key === 'Home') next = radios[0];
        if (event.key === 'End') next = radios[radios.length - 1];
        if (next) { event.preventDefault(); select(next, true); }
      });
    });
  }

  const lightSwitch = $('.light-switch');
  if (lightSwitch) {
    const shots = $$('[data-light-shot]');
    const themeColor = $('meta[name="theme-color"]');
    const themes = { sunlit: '#7cc4ef', golden: '#f39a55', twilight: '#1f2a5c' };
    radioGroup(lightSwitch, radio => {
      const light = radio.dataset.light;
      body.dataset.light = light;
      shots.forEach(shot => {
        const active = shot.dataset.lightShot === light;
        if (active) {
          const img = $('img', shot);
          if (img && img.loading === 'lazy') img.loading = 'eager';
        }
        shot.classList.toggle('is-active', active);
      });
      syncClips();
      if (themeColor) themeColor.setAttribute('content', themes[light] || themes.sunlit);
      Sound.play(light === 'twilight' ? 'tap_magic' : 'tap_wood', 0.4);
      track('light_switch', { light });
    });
    const warm = () => shots.forEach(shot => { const img = $('img', shot); if (img) img.loading = 'eager'; });
    if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 4000 });
    else window.setTimeout(warm, 2500);
  }

  const skinSwitch = $('.skin-switch');
  const heroStage = $('.hero-stage');
  if (skinSwitch && heroStage) {
    radioGroup(skinSwitch, radio => {
      const skin = radio.dataset.skin;
      if (heroStage.dataset.skin === skin) return;
      heroStage.dataset.skin = skin;
      $$('[data-skin-img]', heroStage).forEach(img => {
        const on = img.dataset.skinImg === skin;
        if (on && img.loading === 'lazy') img.loading = 'eager';
        img.classList.toggle('is-active', on);
      });
      $$('.hero-fig', heroStage).forEach((fig, i) => {
        window.setTimeout(() => burst(fig, 'dust', { size: '78%', y: '58%', frameMs: 110 }), i * 70);
      });
      Sound.play('hero_ability', 0.5);
      track('hero_skin', { skin });
    });
    // Warm the skin art and the poof frames once idle.
    const warmSkins = () => { $$('[data-skin-img]', heroStage).forEach(img => { img.loading = 'eager'; }); warmFx('dust'); };
    if ('requestIdleCallback' in window) window.requestIdleCallback(warmSkins, { timeout: 6000 });
  }

  /* Tabs (Throne Hall growth and campaign stages) ------------------------- */
  const raid = document.getElementById('raid');
  $$('[data-tabs]').forEach(container => {
    const tabs = $$('[role="tab"]', container);
    const panelFor = tab => document.getElementById(tab.getAttribute('aria-controls'));
    let ready = false;
    const select = (tab, focus) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = panelFor(t);
        if (panel) {
          panel.hidden = !on;
          const video = $('video.clip', panel);
          if (video && on && ready) {
            panel.classList.remove('is-done');
            try { video.currentTime = 0; } catch (_) { /* not loaded yet */ }
          }
        }
      });
      if (raid && container.closest('#raid')) {
        raid.dataset.biome = tab.id.replace('tab-', '');
        if (ready) Sound.play('war_horn', 0.35);
      } else if (ready) {
        Sound.play('upgrade_complete', 0.35);
      }
      if (focus) tab.focus();
      syncClips();
    };
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', event => {
        let next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = tabs[(index + 1) % tabs.length];
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = tabs[(index - 1 + tabs.length) % tabs.length];
        if (event.key === 'Home') next = tabs[0];
        if (event.key === 'End') next = tabs[tabs.length - 1];
        if (next) { event.preventDefault(); select(next, true); }
      });
      const panel = panelFor(tab);
      if (panel) panel.tabIndex = 0;
    });
    const initial = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
    if (initial) select(initial, false);
    ready = true;
  });

  /* Upgrade toggles: dust, rebuild, fireworks ---------------------------- */
  $$('.flip').forEach(button => {
    const base = button.getAttribute('aria-label').split(':')[0];
    const art = $('.flip-art', button);
    button.addEventListener('pointerenter', () => { warmFx('dust'); warmFx('firework'); }, { once: true });
    button.addEventListener('click', () => {
      const pressed = button.getAttribute('aria-pressed') === 'true';
      button.setAttribute('aria-pressed', String(!pressed));
      $$('img[loading="lazy"]', button).forEach(img => { img.loading = 'eager'; });
      burst(art, 'dust', { size: '96%', y: '62%', frameMs: 100 });
      Sound.play('upgrade_start', 0.45);
      if (!pressed) {
        window.setTimeout(() => {
          burst(art, 'firework', { size: '92%', y: '30%', frameMs: 160, hold: 520 });
          Sound.play('upgrade_complete', 0.45);
        }, 360);
      }
      track('upgrade_preview', { building: base });
    });
  });

  /* Spells: hover to cast its effect ------------------------------------ */
  $$('.spells li[data-fx]').forEach(li => {
    let last = 0;
    const cast = () => {
      const now = performance.now();
      if (now - last < 700) return;
      last = now;
      const kind = li.dataset.fx;
      burst(li, kind, { size: kind === 'ice' ? '78px' : '110px', y: '38%', frameMs: 110, hold: kind === 'ice' ? 520 : 0 });
      Sound.play(li.dataset.sfx, 0.4);
    };
    li.addEventListener('pointerenter', cast);
    li.addEventListener('click', cast);
  });

  /* Toybox: poke everything --------------------------------------------- */
  $$('.toy').forEach(toy => {
    toy.addEventListener('click', () => {
      if (motionOn()) toy.animate([{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '7deg' }, { rotate: '-3deg' }, { rotate: '0deg' }], { duration: 560, easing: 'ease-out' });
      Sound.play(toy.dataset.sfx, 0.5);
    });
  });

  /* Cannon: tracks the pointer, fires on click -------------------------- */
  const turret = $('[data-turret]');
  if (turret) {
    const stage = turret.closest('.defense') || turret.parentElement;
    let idleTimer = 0;
    const muzzle = { se: ['84%', '52%'], ne: ['82%', '26%'], sw: ['16%', '52%'], nw: ['18%', '26%'] };
    const face = (dir) => {
      turret.dataset.facing = dir;
      turret.classList.add('is-tracking');
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => turret.classList.remove('is-tracking'), 3500);
    };
    const aimAt = (x, y) => {
      const r = turret.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height * 0.45);
      face((dy < 0 ? 'n' : 's') + (dx < 0 ? 'w' : 'e'));
    };
    stage.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse' && motionOn()) aimAt(event.clientX, event.clientY);
    });
    stage.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' && !turret.contains(event.target)) aimAt(event.clientX, event.clientY);
    });
    turret.addEventListener('keydown', event => {
      const keys = { ArrowUp: 'n', ArrowDown: 's', ArrowLeft: 'w', ArrowRight: 'e' };
      if (!keys[event.key]) return;
      event.preventDefault();
      const cur = turret.dataset.facing || 'se';
      const k = keys[event.key];
      face(k === 'n' || k === 's' ? k + cur[1] : cur[0] + k);
    });
    turret.addEventListener('click', () => {
      const dir = turret.dataset.facing || 'se';
      turret.classList.add('is-tracking');
      const head = $(dir === 'ne' || dir === 'nw' ? '.head-ne' : '.head-se', turret);
      const back = { se: [-7, -4], sw: [7, -4], ne: [-7, 4], nw: [7, 4] }[dir];
      if (motionOn() && head) head.animate([{ translate: '0 0' }, { translate: `${back[0]}px ${back[1]}px`, offset: 0.25 }, { translate: '0 0' }], { duration: 380, easing: 'ease-out' });
      burst(turret, 'boom', { size: '46%', x: muzzle[dir][0], y: muzzle[dir][1], frameMs: 75 });
      Sound.play('cannon_boom', 0.55);
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => turret.classList.remove('is-tracking'), 3500);
      track('cannon_fire', { facing: dir });
    });
    turret.addEventListener('pointerenter', () => warmFx('boom'), { once: true });
  }

  /* Hero parallax (fine pointers only) --------------------------------- */
  const hero = $('.hero');
  const frame = $('.diorama-frame');
  if (hero && frame) {
    let raf = 0;
    let target = [0, 0];
    hero.addEventListener('pointermove', event => {
      if (!finePointer.matches || !motionOn()) return;
      const r = frame.getBoundingClientRect();
      target = [
        Math.max(-1, Math.min(1, ((event.clientX - r.left) / r.width) * 2 - 1)),
        Math.max(-1, Math.min(1, ((event.clientY - r.top) / r.height) * 2 - 1))
      ];
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        frame.style.setProperty('--px', target[0].toFixed(3));
        frame.style.setProperty('--py', target[1].toFixed(3));
      });
    });
    hero.addEventListener('pointerleave', () => {
      frame.style.setProperty('--px', '0');
      frame.style.setProperty('--py', '0');
    });
  }

  /* Kingdom map: drag, pinch, zoom, hotspots ---------------------------- */
  const map = $('[data-map]');
  if (map) {
    const viewport = $('.map-viewport', map);
    const world = $('.map-world', map);
    const img = $('img', world);
    const card = $('.map-card', map);
    const spots = $$('.spot', world);
    const MIN = 1;
    const MAX = 6;
    const DETAIL = 1.7;
    let s = 1, x = 0, y = 0;
    const size = () => [viewport.clientWidth, viewport.clientHeight];
    const clamp = () => {
      const [w, h] = size();
      s = Math.min(MAX, Math.max(MIN, s));
      x = Math.min(0, Math.max(w - w * s, x));
      y = Math.min(0, Math.max(h - h * s, y));
    };
    const apply = (ease) => {
      clamp();
      world.classList.toggle('is-easing', Boolean(ease));
      world.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
      world.style.setProperty('--s', s.toFixed(3));
      viewport.classList.toggle('is-zoomed', s > 1.01);
      map.dataset.detail = s < DETAIL ? 'far' : 'near';
      if (s > 1.6 && img.sizes !== '4000px') img.sizes = '4000px';
    };
    const zoomAt = (factor, cx, cy, ease) => {
      const next = Math.min(MAX, Math.max(MIN, s * factor));
      const k = next / s;
      x = cx - (cx - x) * k;
      y = cy - (cy - y) * k;
      s = next;
      apply(ease);
    };
    const center = (nx, ny, scale, ease) => {
      const [w, h] = size();
      s = scale;
      x = w / 2 - nx * w * s;
      y = h / 2 - ny * h * s;
      apply(ease);
    };
    const home = () => center(0.5, 0.5, window.innerWidth < 620 ? 3 : 2.2, false);
    home();
    window.addEventListener('resize', () => apply(false));

    $$('[data-zoom]', map).forEach(btn => btn.addEventListener('click', () => {
      const [w, h] = size();
      const mode = btn.dataset.zoom;
      if (mode === 'reset') center(0.5, 0.5, 1, true);
      else zoomAt(mode === 'in' ? 1.5 : 1 / 1.5, w / 2, h / 2, true);
      track('map_zoom', { mode });
    }));

    viewport.addEventListener('wheel', event => {
      if (!event.ctrlKey && !event.metaKey) return; // plain wheel scrolls the page
      event.preventDefault();
      const r = viewport.getBoundingClientRect();
      zoomAt(Math.exp(-event.deltaY * 0.01), event.clientX - r.left, event.clientY - r.top, false);
    }, { passive: false });

    viewport.addEventListener('keydown', event => {
      const step = 60;
      const [w, h] = size();
      const actions = {
        ArrowLeft: () => { x += step; apply(true); }, ArrowRight: () => { x -= step; apply(true); },
        ArrowUp: () => { y += step; apply(true); }, ArrowDown: () => { y -= step; apply(true); },
        '+': () => zoomAt(1.4, w / 2, h / 2, true), '=': () => zoomAt(1.4, w / 2, h / 2, true),
        '-': () => zoomAt(1 / 1.4, w / 2, h / 2, true), '0': () => center(0.5, 0.5, 1, true)
      };
      if (actions[event.key]) { event.preventDefault(); actions[event.key](); }
    });

    const pointers = new Map();
    let pinch = null;
    let moved = 0;
    viewport.addEventListener('pointerdown', event => {
      if (event.target.closest('.spot')) return;
      pointers.set(event.pointerId, [event.clientX, event.clientY]);
      moved = 0;
      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s };
      }
    });
    viewport.addEventListener('pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      const prev = pointers.get(event.pointerId);
      const cur = [event.clientX, event.clientY];
      pointers.set(event.pointerId, cur);
      if (pointers.size === 2 && pinch) {
        const [a, b] = Array.from(pointers.values());
        const r = viewport.getBoundingClientRect();
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt((pinch.s * d / pinch.d) / s, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, false);
        return;
      }
      if (event.pointerType === 'touch' && s <= 1.01) return;
      const dx = cur[0] - prev[0];
      const dy = cur[1] - prev[1];
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 4 && !viewport.classList.contains('is-dragging')) {
        viewport.classList.add('is-dragging');
        try { viewport.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
      }
      x += dx;
      y += dy;
      apply(false);
    });
    const release = event => {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinch = null;
      if (!pointers.size) viewport.classList.remove('is-dragging');
    };
    viewport.addEventListener('pointerup', release);
    viewport.addEventListener('pointercancel', release);

    const cardArt = $('.map-card-art', card);
    const cardName = $('.map-card-name', card);
    const cardText = $('.map-card-text', card);
    const closeCard = () => {
      card.hidden = true;
      spots.forEach(sp => sp.setAttribute('aria-pressed', 'false'));
    };
    spots.forEach(spot => {
      spot.setAttribute('aria-pressed', 'false');
      spot.addEventListener('click', () => {
        spots.forEach(sp => sp.setAttribute('aria-pressed', String(sp === spot)));
        cardArt.src = spot.dataset.art;
        cardName.textContent = spot.dataset.name;
        cardText.textContent = spot.dataset.text;
        card.hidden = false;
        const nx = parseFloat(spot.style.getPropertyValue('--x')) / 100;
        const ny = parseFloat(spot.style.getPropertyValue('--y')) / 100;
        center(nx, ny + 0.04, Math.max(s, spot.classList.contains('spot-scenery') ? 2.4 : 3), true);
        Sound.play('tap_wood', 0.45);
        track('map_spot', { spot: spot.dataset.name });
      });
    });
    $('.map-card-close', card).addEventListener('click', closeCard);
  }

  /* Trailer dialog ------------------------------------------------------ */
  const trailer = document.getElementById('trailer');
  const opener = $('[data-trailer-open]');
  if (trailer && opener && typeof trailer.showModal === 'function') {
    const video = $('video', trailer);
    const close = () => { video.pause(); trailer.close(); };
    opener.addEventListener('click', event => {
      event.preventDefault();
      if (video.dataset.poster && !video.poster) video.poster = video.dataset.poster;
      trailer.showModal();
      Sound.hold(true);
      syncClips();
      video.preload = 'auto';
      if (!reduceMotion.matches) { const p = video.play(); if (p) p.catch(() => {}); }
      track('trailer_open', {});
    });
    $('[data-trailer-close]', trailer).addEventListener('click', close);
    trailer.addEventListener('click', event => { if (event.target === trailer) close(); });
    trailer.addEventListener('close', () => { video.pause(); Sound.hold(false); syncClips(); });
  }

  /* Motion preference ---------------------------------------------------- */
  const motionToggle = $('[data-motion-toggle]');
  const motionLabel = motionToggle && $('.motion-label', motionToggle);
  let userPaused = false;
  let userForced = false;
  try { userPaused = window.localStorage.getItem('jt-motion') === 'off'; } catch (_) { /* storage unavailable */ }
  const applyMotion = () => {
    const off = userPaused || (!userForced && (reduceMotion.matches || saveData)) || document.hidden;
    doc.classList.toggle('motion-off', off);
    if (motionToggle) {
      const paused = userPaused || (!userForced && (reduceMotion.matches || saveData));
      motionToggle.setAttribute('aria-pressed', String(paused));
      if (motionLabel) motionLabel.textContent = paused ? 'Play motion' : 'Pause motion';
    }
    syncClips();
  };
  if (motionToggle) {
    motionToggle.addEventListener('click', () => {
      userPaused = motionToggle.getAttribute('aria-pressed') !== 'true';
      try { window.localStorage.setItem('jt-motion', userPaused ? 'off' : 'on'); } catch (_) { /* ignore */ }
      // An explicit tap on Play overrides the system hint for this visit only.
      userForced = !userPaused;
      applyMotion();
    });
  }
  reduceMotion.addEventListener('change', applyMotion);
  document.addEventListener('visibilitychange', applyMotion);
  applyMotion();
})();
