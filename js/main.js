/* Joe Town — gojoetown.com, v16.
   Progressive enhancement only. Without this file every section still reads:
   posters stand in for footage, lists stand in for toys, and nothing makes a
   sound unless the visitor asks for it. */
(() => {
  'use strict';

  const doc = document.documentElement;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const art = name => `images/v16/art/${name}.webp`;
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const hasIO = 'IntersectionObserver' in window;

  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }

  /* Scroll depth. GA4's built-in scroll tracking is switched off for this stream: a cached
     gtag.js runs before the page is laid out, sees a one-screen document and logged a 90%
     scroll on every visit. This sends the same event and parameter, only after a real
     scroll reaches 90% of the page. */
  (() => {
    let queued = false;
    const check = () => {
      queued = false;
      if ((window.scrollY + window.innerHeight) / Math.max(doc.scrollHeight, 1) < 0.9) return;
      window.removeEventListener('scroll', onScroll);
      track('scroll', { percent_scrolled: 90 });
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    window.addEventListener('scroll', onScroll, { passive: true });
  })();
  // A light tap of haptics where the browser offers it (Android); silent elsewhere.
  const buzz = pattern => { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) { /* ignore */ } };
  const phone = window.matchMedia('(max-width: 760px)');

  /* Motion preference --------------------------------------------------- */
  let stored = null;
  try { stored = window.localStorage.getItem('jt-motion'); } catch (_) { /* storage unavailable */ }
  let motion = stored ? stored === 'on' : !(reduceQuery.matches || saveData);
  const motionListeners = [];
  const onMotion = fn => { motionListeners.push(fn); };
  const setMotion = (value, persist) => {
    motion = value;
    doc.classList.toggle('motion-on', motion);
    doc.classList.toggle('motion-off', !motion);
    if (persist) { try { window.localStorage.setItem('jt-motion', motion ? 'on' : 'off'); } catch (_) { /* ignore */ } }
    motionListeners.forEach(fn => fn(motion));
  };
  setMotion(motion, false);
  reduceQuery.addEventListener && reduceQuery.addEventListener('change', e => { if (!stored) setMotion(!e.matches, false); });

  $$('[data-motion-toggle]').forEach(btn => {
    const label = $('span', btn);
    const use = $('use', btn);
    const paint = () => {
      btn.setAttribute('aria-pressed', String(!motion));
      if (label) label.textContent = motion ? 'Pause motion' : 'Play motion';
      if (use) use.setAttribute('href', `images/icons.svg#${motion ? 'i-pause' : 'i-play'}`);
    };
    paint();
    onMotion(paint);
    btn.addEventListener('click', () => {
      stored = motion ? 'off' : 'on';
      setMotion(!motion, true);
      track('motion_toggle', { on: motion });
    });
  });

  /* Sound: off by default, never autoplays, only the game's own audio ---- */
  const Sound = (() => {
    const toggle = $('[data-sound-toggle]');
    const label = toggle && $('.sound-label', toggle);
    const use = toggle && $('use', toggle);
    const beds = {
      village: { src: 'audio/village-peace-excerpt.m4a', volume: 0.4 },
      raid: { src: 'audio/battle-theme-excerpt.m4a', volume: 0.34 }
    };
    const cache = {};
    const visible = new Set();
    let on = false;
    let current = null;

    const fade = (audio, to, ms, done) => {
      const from = audio.volume;
      const start = performance.now();
      const step = now => {
        const t = Math.min(1, (now - start) / ms);
        audio.volume = clamp(from + (to - from) * t);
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
      const want = !on ? null : names.has('raid') ? 'raid' : names.has('village') ? 'village' : null;
      if (want === current) return;
      if (current) { const old = bedAudio(current); fade(old, 0, 700, () => old.pause()); }
      current = want;
      if (want) {
        const audio = bedAudio(want);
        const p = audio.play();
        if (p) p.catch(() => {});
        fade(audio, beds[want].volume, 900);
      }
    };
    const setOn = value => {
      on = value;
      if (toggle) {
        toggle.setAttribute('aria-pressed', String(on));
        if (label) label.textContent = on ? 'Sound on' : 'Sound off';
        if (use) use.setAttribute('href', `images/icons.svg#${on ? 'i-sound-on' : 'i-sound-off'}`);
      }
      if (!on && current) { const old = bedAudio(current); fade(old, 0, 300, () => old.pause()); current = null; }
      chooseBed();
    };
    function voice(name, volume) {
      if (!cache[name]) { cache[name] = new Audio(`audio/sfx_${name}.m4a`); cache[name].preload = 'auto'; }
      const v = cache[name].cloneNode();
      v.volume = volume == null ? 0.55 : volume;
      const p = v.play();
      if (p) p.catch(() => {});
    }
    // play() respects the sound switch; force plays a single effect the visitor tapped for.
    const play = (name, volume, force) => { if (name && (on || force)) voice(name, volume); };
    if (toggle) {
      toggle.addEventListener('click', () => {
        setOn(!on);
        if (on) play('tap_magic', 0.45);
        track('sound_toggle', { on });
      });
    }
    if (hasIO) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); });
        chooseBed();
      }, { threshold: 0.25 });
      $$('[data-bed]').forEach(el => io.observe(el));
    }
    document.addEventListener('visibilitychange', () => {
      if (!current) return;
      const audio = bedAudio(current);
      if (document.hidden) audio.pause(); else { const p = audio.play(); if (p) p.catch(() => {}); }
    });
    return { play, isOn: () => on };
  })();

  /* Header, nav, store links ------------------------------------------- */
  const header = $('.site-header');
  const progress = $('.scroll-progress');
  let headerTick = false;
  const onScrollHeader = () => {
    headerTick = false;
    if (!header) return;
    header.classList.toggle('is-stuck', window.scrollY > 12);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? clamp(window.scrollY / max) : 0})`;
    }
  };
  onScrollHeader();
  window.addEventListener('scroll', () => { if (!headerTick) { headerTick = true; requestAnimationFrame(onScrollHeader); } }, { passive: true });

  const nav = $('.site-nav');
  const navToggle = $('.nav-toggle');
  if (nav && navToggle) {
    const setOpen = open => {
      if (open === nav.classList.contains('is-open')) return;
      nav.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      doc.classList.toggle('menu-open', open);
      document.dispatchEvent(new CustomEvent('jt:menu', { detail: open }));
      if (open) Sound.play('ui_click', 0.35);
    };
    navToggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    $$('.nav-links a', nav).forEach(a => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); navToggle.focus(); } });
    document.addEventListener('click', e => { if (!nav.contains(e.target) || e.target.classList.contains('nav-scrim')) setOpen(false); });
    window.addEventListener('resize', () => { if (!window.matchMedia('(max-width: 960px)').matches) setOpen(false); });
  }
  if (hasIO) {
    const links = new Map($$('.nav-links a').map(a => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        const a = links.get(e.target.id);
        if (!a) return;
        if (e.isIntersecting) { links.forEach(l => l.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }
  $$('[data-store]').forEach(a => a.addEventListener('click', () => track('app_store_click', { link_url: a.href, placement: a.dataset.store })));

  /* Dock: the store button under the thumb, out of the way of the page's own. */
  (() => {
    const dock = $('[data-dock]');
    if (!dock || !hasIO) return;
    const blockers = new Set();
    let menuOpen = false;
    let dialogOpen = false;
    const paint = () => dock.classList.toggle('is-hidden', menuOpen || dialogOpen || blockers.size > 0);
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) blockers.add(e.target); else blockers.delete(e.target); });
      paint();
    }, { threshold: 0.15 });
    $$('.hero-ctas, .closing, .site-footer').forEach(el => io.observe(el));
    // The eras scene has its own controls at the bottom of the screen; step aside while it plays.
    const scene = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) blockers.add(e.target); else blockers.delete(e.target); });
      paint();
    }, { rootMargin: '-40% 0px -40% 0px' });
    $$('#eras').forEach(el => scene.observe(el));
    document.addEventListener('jt:menu', e => { menuOpen = e.detail; paint(); });
    document.addEventListener('jt:dialog', e => { dialogOpen = e.detail; paint(); });
  })();

  /* Hero parallax: the floating sprites lean toward the pointer -------- */
  (() => {
    const hero = $('.hero');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1001px)');
    if (!hero) return;
    let raf = 0;
    let tx = 0, ty = 0, x = 0, y = 0;
    const step = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      hero.style.setProperty('--px', x.toFixed(3));
      hero.style.setProperty('--py', y.toFixed(3));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const aim = (nx, ny) => { tx = nx; ty = ny; if (!raf) raf = requestAnimationFrame(step); };
    hero.addEventListener('pointermove', e => {
      if (!motion || !fine.matches || e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      aim(clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1));
    });
    hero.addEventListener('pointerleave', () => aim(0, 0));
    onMotion(on => { if (!on) aim(0, 0); });
  })();

  /* Footage: play only while on screen and while motion is on ---------- */
  const clips = $$('video.clip');
  const onScreen = new Set();
  const want = video => motion && onScreen.has(video) && !video.dataset.held && !video.dataset.ended;
  const sync = video => {
    if (want(video)) {
      if (video.readyState === 0 && video.preload !== 'auto') { video.preload = 'auto'; }
      const p = video.play();
      if (p) p.catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  };
  clips.forEach(video => {
    video.muted = true;
    video.addEventListener('playing', () => video.classList.add('is-playing'));
  });
  if (hasIO) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); sync(e.target); });
    }, { threshold: 0.2, rootMargin: '120px 0px' });
    clips.forEach(v => io.observe(v));
  }
  onMotion(() => clips.forEach(sync));
  document.addEventListener('visibilitychange', () => clips.forEach(v => { if (document.hidden) v.pause(); else sync(v); }));

  /* Raid captions + replay --------------------------------------------- */
  $$('video[data-captions]').forEach(video => {
    const track_ = $(`[data-caption-track="${video.dataset.captions}"]`);
    const out = video.parentElement && $('[data-caption-out]', video.parentElement);
    const replay = video.parentElement && $('[data-replay]', video.parentElement);
    if (!track_) return;
    const cues = $$('li[data-at]', track_).map(li => ({ at: parseFloat(li.dataset.at), li, text: li.textContent.trim() }));
    let active = -1;
    const show = i => {
      if (i === active) return;
      active = i;
      cues.forEach((c, j) => c.li.classList.toggle('is-active', j === i));
      if (!out) return;
      out.classList.add('is-swap');
      setTimeout(() => {
        out.textContent = i >= 0 ? cues[i].text : '';
        out.classList.remove('is-swap');
        out.classList.toggle('is-on', i >= 0);
      }, 180);
    };
    video.addEventListener('timeupdate', () => {
      let i = -1;
      cues.forEach((c, j) => { if (video.currentTime >= c.at) i = j; });
      show(i);
    });
    video.addEventListener('ended', () => {
      video.dataset.ended = '1';
      if (replay) replay.hidden = false;
      Sound.play('star_fanfare', 0.4);
    });
    if (replay) {
      replay.addEventListener('click', () => {
        delete video.dataset.ended;
        replay.hidden = true;
        video.currentTime = 0;
        if (!motion) { stored = 'on'; setMotion(true, true); }
        const p = video.play();
        if (p) p.catch(() => {});
        Sound.play('war_horn', 0.4);
        track('raid_replay', {});
      });
    }
    // With motion off the raid never starts, so offer the button up front.
    onMotion(on => { if (replay && !on) replay.hidden = false; else if (replay && !video.dataset.ended) replay.hidden = true; });
    if (replay && !motion) replay.hidden = false;
  });

  /* Eras: one town, three districts, morphed by scroll ----------------- */
  (() => {
    const section = $('#eras');
    if (!section) return;
    const board = $('.eras-board', section);
    const layers = $$('.era-layer', section);
    const items = $$('[data-era-item]', section);
    const tabs = $$('[data-era-go]', section);
    const meter = $('.era-meter', section);
    const seam = $('.era-seam', section);
    const videos = layers.map(l => $('video', l));
    const D = 12; // diagonal lean of the wipe, in % of width
    let era = -1;
    let scrolly = false;

    const clipFor = p => {
      if (p <= 0) return 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)';
      if (p >= 1) return 'none';
      const e = (1 - p) * (100 + 2 * D) - D;
      return `polygon(${e + D}% 0, 100% 0, 100% 100%, ${e - D}% 100%)`;
    };
    const setEra = i => {
      if (i === era) return;
      era = i;
      section.dataset.era = String(i);
      items.forEach((el, j) => el.classList.toggle('is-active', j === i));
      tabs.forEach((t, j) => { t.classList.toggle('is-active', j === i); t.setAttribute('aria-pressed', String(j === i)); });
      if (meter) meter.style.setProperty('--era-i', i);
      videos.forEach((v, j) => {
        if (!v) return;
        if (j === i) delete v.dataset.held; else v.dataset.held = '1';
        sync(v);
      });
    };
    const paint = (p1, p2) => {
      layers[1].style.clipPath = clipFor(p1);
      layers[2].style.clipPath = clipFor(p2);
      const wiping = (p1 > 0 && p1 < 1) ? p1 : (p2 > 0 && p2 < 1) ? p2 : null;
      board.classList.toggle('is-wiping', wiping !== null);
      if (wiping !== null && seam) {
        const w = board.clientWidth;
        const h = board.clientHeight;
        const e = (1 - wiping) * (100 + 2 * D) - D;
        const lean = Math.atan((2 * D / 100 * w) / h) * 180 / Math.PI;
        seam.style.transform = `translateX(${(e / 100) * w - 5}px) skewX(${-lean}deg)`;
      }
    };
    const fromScroll = () => {
      const r = section.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = span > 0 ? clamp(-r.top / span) : 0;
      const p1 = clamp((p - 0.26) / 0.14);
      const p2 = clamp((p - 0.6) / 0.14);
      paint(p1, p2);
      setEra(p < 0.33 ? 0 : p < 0.67 ? 1 : 2);
    };
    let ticking = false;
    const onScroll = () => {
      if (!scrolly || ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; fromScroll(); });
    };
    const configure = () => {
      scrolly = motion;
      section.classList.toggle('is-scrolly', scrolly);
      if (scrolly) fromScroll();
      else { const i = Math.max(0, era); era = -1; paint(i >= 1 ? 1 : 0, i >= 2 ? 1 : 0); setEra(i); }
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => {
      track('era_tab', { era: i });
      Sound.play('ui_click', 0.4);
      if (scrolly) {
        const r = section.getBoundingClientRect();
        const span = r.height - window.innerHeight;
        const target = [0.12, 0.5, 0.88][i];
        window.scrollTo({ top: window.scrollY + r.top + span * target, behavior: 'smooth' });
      } else {
        paint(i >= 1 ? 1 : 0, i >= 2 ? 1 : 0);
        setEra(i);
      }
    }));
    // On touch screens a sideways swipe on the town moves between districts.
    let sx = 0, sy = 0, st = 0;
    board.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = performance.now(); }, { passive: true });
    board.addEventListener('touchend', e => {
      const t = e.changedTouches[0];
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.4 || performance.now() - st > 700) return;
      const next = clamp(Math.max(0, era) + (dx < 0 ? 1 : -1), 0, 2);
      if (next !== era) { buzz(8); tabs[next].click(); }
    }, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onMotion(configure);
    setEra(0);
    configure();
  })();

  /* Walking sprites: lanes and the flock ------------------------------- */
  (() => {
    const lanes = $$('.sprite-strip[data-walk="lane"]');
    const walkers = lanes.map(el => ({ el, lane: el.parentElement, x: rand(0.1, 0.5), dir: 1, speed: rand(52, 66), pauseUntil: 0, nextPeck: performance.now() + rand(2500, 6000), visible: false }));
    let last = performance.now();
    let raf = 0;
    const frame = now => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let any = false;
      walkers.forEach(w => {
        if (!w.visible) return;
        any = true;
        const laneW = w.lane.clientWidth;
        const size = w.el.clientWidth;
        if (now < w.pauseUntil) return;
        if (w.el.classList.contains('is-pecking')) w.el.classList.remove('is-pecking');
        if (now > w.nextPeck) {
          w.el.classList.add('is-pecking');
          w.pauseUntil = now + rand(650, 1100);
          w.nextPeck = now + rand(3500, 8000);
          return;
        }
        w.x += (w.dir * w.speed * dt) / Math.max(1, laneW);
        const max = 1 - size / Math.max(1, laneW);
        if (w.x > max) { w.x = max; w.dir = -1; w.pauseUntil = now + 500; }
        if (w.x < 0) { w.x = 0; w.dir = 1; w.pauseUntil = now + 500; }
        w.el.style.transform = `translateX(${w.x * laneW}px) scaleX(${w.dir})`;
      });
      if (any && motion) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && motion) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    walkers.forEach(w => { w.el.style.transform = `translateX(${w.x * w.lane.clientWidth}px)`; });
    if (hasIO) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => { const w = walkers.find(x => x.lane === e.target); if (w) w.visible = e.isIntersecting; });
        kick();
      });
      walkers.forEach(w => io.observe(w.lane));
    }
    onMotion(kick);

    // The flock: tap to peck, and every bird turns to watch the pointer.
    const flock = $('#flock');
    if (!flock) return;
    const hens = $$('.hen', flock);
    hens.forEach(hen => {
      const btn = $('.hen-btn', hen);
      const strip = $('.sprite-strip', hen);
      let timer = 0;
      btn.addEventListener('click', () => {
        strip.classList.add('is-pecking');
        buzz(8);
        clearTimeout(timer);
        timer = setTimeout(() => strip.classList.remove('is-pecking'), 720);
        Sound.play('chicken_cluck', 0.5);
        track('flock_tap', { hen: hen.dataset.hen });
      });
    });
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    flock.addEventListener('pointermove', e => {
      if (!finePointer.matches) return;
      hens.forEach(hen => {
        const strip = $('.sprite-strip', hen);
        const r = strip.getBoundingClientRect();
        strip.style.scale = e.clientX < r.left + r.width / 2 - 20 ? '-1 1' : '';
      });
    });
    flock.addEventListener('pointerleave', () => hens.forEach(h => { $('.sprite-strip', h).style.scale = ''; }));

    // Costume switch, as a radio group.
    const options = $$('[data-costume-set]', flock);
    const choose = (btn, focus) => {
      const value = btn.dataset.costumeSet;
      if (flock.dataset.costume === value) return;
      flock.dataset.costume = value;
      options.forEach(o => {
        const on = o === btn;
        o.classList.toggle('is-active', on);
        o.setAttribute('aria-checked', String(on));
        o.tabIndex = on ? 0 : -1;
      });
      if (focus) btn.focus();
      $$('.poof', flock).forEach((p, i) => { p.classList.remove('is-on'); void p.offsetWidth; setTimeout(() => p.classList.add('is-on'), i * 60); });
      Sound.play('swoosh', 0.4);
      track('flock_costume', { costume: value });
    };
    options.forEach((btn, i) => {
      btn.addEventListener('click', () => choose(btn));
      btn.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const next = options[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + options.length) % options.length];
        choose(next, true);
      });
    });
    // Warm the orbit strips so the switch is instant.
    const warm = () => $$('[data-strip-orbit]', flock).forEach(s => { const img = new Image(); img.src = art(s.dataset.stripOrbit); });
    if (hasIO) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { warm(); io.disconnect(); } }, { rootMargin: '400px 0px' }); io.observe(flock); }
  })();

  /* Knock-down toy ------------------------------------------------------ */
  $$('.knock-card').forEach(card => {
    const sr = $('.sr-only', card);
    const ruinImg = $('.ruined', card);
    if (ruinImg) { ruinImg.loading = 'lazy'; }
    card.addEventListener('click', () => {
      const down = card.getAttribute('aria-pressed') !== 'true';
      card.setAttribute('aria-pressed', String(down));
      if (sr) sr.textContent = down ? ', rebuild' : ', knock down';
      if (down) {
        buzz([14, 40, 22]);
        Sound.play(Math.random() < 0.5 ? 'building_collapse' : 'wall_crumble', 0.5);
        if (motion) {
          card.classList.remove('is-shaking'); void card.offsetWidth; card.classList.add('is-shaking');
          const dust = document.createElement('span');
          dust.className = 'burst';
          dust.style.backgroundImage = `url(${art(['fx_dust_0', 'fx_dust_1', 'fx_dust_2'][Math.floor(Math.random() * 3)])})`;
          card.appendChild(dust);
          setTimeout(() => dust.remove(), 760);
          const colors = ['#c98a4b', '#e8604c', '#f6e6c8', '#8d5a2b', '#b9b2a6'];
          for (let i = 0; i < 10; i++) {
            const s = document.createElement('span');
            s.className = 'shard';
            const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
            const d = rand(40, 95);
            s.style.left = `${rand(38, 62)}%`;
            s.style.top = `${rand(45, 62)}%`;
            s.style.background = colors[i % colors.length];
            s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
            s.style.setProperty('--dy', `${Math.sin(a) * d * 0.7 + 50}px`);
            s.style.setProperty('--rot', `${rand(-260, 260)}deg`);
            card.appendChild(s);
            setTimeout(() => s.remove(), 860);
          }
        }
        track('knock_down', { building: card.dataset.ruin });
      } else {
        Sound.play('upgrade_complete', 0.4);
      }
    });
  });

  /* Raid switch: an early and a late campaign raid --------------------- */
  (() => {
    const buttons = $$('[data-raid]');
    if (!buttons.length) return;
    const choose = (btn, focus) => {
      const key = btn.dataset.raid;
      buttons.forEach(b => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
      if (focus) btn.focus();
      $$('[data-raid-panel]').forEach(panel => {
        const on = panel.dataset.raidPanel === key;
        const video = $('video', panel);
        if (!on) { panel.hidden = true; if (video && !video.paused) video.pause(); return; }
        if (!panel.hidden) return;
        panel.hidden = false;
        panel.classList.remove('is-in'); void panel.offsetWidth; panel.classList.add('is-in');
        if (video) {
          delete video.dataset.ended;
          try { video.currentTime = 0; } catch (_) { /* not loaded yet */ }
          const replay = $('[data-replay]', panel);
          if (replay) replay.hidden = motion;
          onScreen.add(video);
          sync(video);
        }
      });
      $$('[data-caption-track]').forEach(t => { t.hidden = t.dataset.captionTrack !== key; });
      Sound.play('war_horn', 0.35);
      track('raid_switch', { raid: key });
    };
    buttons.forEach((btn, i) => {
      btn.addEventListener('click', () => { if (btn.getAttribute('aria-checked') !== 'true') choose(btn); });
      btn.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        choose(buttons[(i + 1) % buttons.length], true);
      });
    });
  })();

  /* Army: every troop, hero and siege machine on its four game poses --- */
  (() => {
    const root = $('[data-army]');
    if (!root) return;
    const unit = $('[data-army-unit]', root);
    const arena = $('[data-army-arena]', root);
    const strikeBtn = $('[data-army-strike]', root);
    const impact = $('.impact', arena);
    const nameOut = $('[data-army-name]', root);
    const roleOut = $('[data-army-role]', root);
    const chipsOut = $('[data-army-chips]', root);
    const options = $$('.army-pick button', root);
    let current = null;
    let poseTimer = 0;
    let striking = false;
    let visible = false;
    let touched = false;
    let autoTimer = 0;
    let poseStep = 0;
    const preload = src => { const img = new Image(); img.src = src; };
    // Strips: one image, four cells. Posed units (Brawler Joe, Feather Archer): four images.
    const frame = i => {
      if (!current) return;
      if (current.poses) unit.style.backgroundImage = `url(${art(current.poses[i])})`;
      else unit.style.backgroundPosition = `${[0, 33.333, 66.667, 100][i]}% 0`;
    };
    const march = () => {
      clearTimeout(poseTimer);
      poseTimer = 0;
      if (!current || striking) return;
      if (!current.poses) { unit.style.backgroundPosition = ''; unit.classList.toggle('is-marching', motion); return; }
      frame(motion ? poseStep++ % 2 : 0);
      if (motion) poseTimer = setTimeout(march, 450);
    };
    const strike = (auto) => {
      if (!current || striking) return;
      striking = true;
      clearTimeout(poseTimer);
      unit.classList.remove('is-marching');
      frame(2);
      setTimeout(() => {
        frame(3);
        impact.classList.remove('is-on'); void impact.offsetWidth; impact.classList.add('is-on');
        Sound.play(current.sfx, auto ? 0.22 : 0.5, !auto);
        if (!auto) buzz(12);
        setTimeout(() => { striking = false; march(); }, 460);
      }, motion ? 260 : 120);
      if (!auto) track('army_strike', { unit: current.name });
    };
    const choose = (btn, focus, quiet) => {
      options.forEach(o => { const on = o === btn; o.classList.toggle('is-active', on); o.setAttribute('aria-checked', String(on)); o.tabIndex = on ? 0 : -1; });
      if (focus) btn.focus();
      const poses = btn.dataset.poses ? btn.dataset.poses.split(/\s+/) : null;
      current = { poses, strip: btn.dataset.strip, sfx: btn.dataset.sfx, name: $('span', btn).textContent };
      if (poses) poses.forEach(p => preload(art(p)));
      unit.classList.toggle('is-poses', Boolean(poses));
      unit.style.backgroundPosition = '';
      unit.style.backgroundImage = `url(${art(poses ? poses[0] : current.strip)})`;
      unit.classList.remove('is-swap'); void unit.offsetWidth;
      if (motion && !quiet) unit.classList.add('is-swap');
      nameOut.textContent = current.name;
      roleOut.textContent = btn.dataset.role;
      chipsOut.textContent = btn.dataset.chips;
      strikeBtn.setAttribute('aria-label', `Strike with ${current.name}`);
      striking = false;
      poseStep = 0;
      march();
      if (!quiet) { Sound.play('ui_click', 0.25); track('army_pick', { unit: current.name }); }
    };
    options.forEach((btn, i) => {
      btn.addEventListener('click', () => { touched = true; choose(btn); });
      btn.addEventListener('keydown', e => {
        const cols = getComputedStyle(btn.parentElement.parentElement).gridTemplateColumns.split(' ').length || 1;
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
        if (!step) return;
        e.preventDefault();
        touched = true;
        choose(options[(i + step + options.length) % options.length], true);
      });
    });
    strikeBtn.addEventListener('click', e => { e.stopPropagation(); touched = true; strike(false); });
    arena.addEventListener('click', () => { touched = true; strike(false); });
    choose(options.find(o => o.getAttribute('aria-checked') === 'true') || options[0], false, true);
    // While the stage is on screen and nobody has touched it, it shows off a strike now and then.
    const auto = () => {
      clearTimeout(autoTimer);
      autoTimer = 0;
      if (!visible || !motion || touched || document.hidden) return;
      autoTimer = setTimeout(() => { strike(true); auto(); }, 2600);
    };
    if (hasIO) new IntersectionObserver(es => { visible = es[0].isIntersecting; auto(); }, { threshold: 0.5 }).observe(arena);
    onMotion(() => { march(); auto(); });
    document.addEventListener('visibilitychange', auto);
  })();

  /* Roster marquees ----------------------------------------------------- */
  $$('[data-marquee]').forEach(m => {
    const track_ = $('.marquee-track', m);
    const items = Array.from(track_.children);
    items.forEach(li => {
      const copy = li.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track_.appendChild(copy);
    });
    m.style.setProperty('--marquee-dur', `${items.length * 4.2}s`);
  });
  document.addEventListener('pointerenter', e => {
    const li = e.target.closest && e.target.closest('.marquee-track li[data-sfx]');
    if (li) Sound.play(li.dataset.sfx, 0.35);
  }, true);

  /* Result figurines ---------------------------------------------------- */
  $$('.figurine').forEach(f => f.addEventListener('click', () => {
    f.classList.remove('is-cheer'); void f.offsetWidth; f.classList.add('is-cheer');
    buzz(10);
    if (motion && f.dataset.sfx === 'result_rally') {
      const fw = document.createElement('span');
      fw.className = 'burst';
      fw.style.backgroundImage = `url(${art(Math.random() < 0.5 ? 'fx_firework_0' : 'fx_firework_1')})`;
      f.appendChild(fw);
      setTimeout(() => fw.remove(), 760);
    }
    Sound.play(f.dataset.sfx, 0.6, true);
    track('result_sound', { result: f.dataset.sfx });
  }));

  /* Heroes: four outfits, each with its own march and ability pose ----- */
  (() => {
    const options = $$('[data-skin]');
    const pedestals = $$('.pedestal[data-hero]');
    if (!options.length) return;
    const skinNames = {
      classic: 'Classic Royal: everyone starts with it.',
      sunfire: 'Sunfire Champion: gold plate and a flame-red plume.',
      frostborn: 'Alpine Frostborn: ice-blue armor from the high passes.',
      shadow: 'Midnight Shadow: dark plate for raids after sundown.',
    };
    const out = $('[data-skin-name]');
    const choose = (btn, focus) => {
      const skin = btn.dataset.skin;
      options.forEach(o => { const on = o === btn; o.classList.toggle('is-active', on); o.setAttribute('aria-checked', String(on)); o.tabIndex = on ? 0 : -1; });
      if (focus) btn.focus();
      if (out) out.textContent = skinNames[skin] || '';
      pedestals.forEach((ped, i) => {
        const img = $('[data-skin-img]', ped);
        const src = art(ped.dataset[skin]);
        if (!img || img.getAttribute('src') === src) return;
        img.classList.add('is-swap');
        const pre = new Image();
        pre.src = src;
        const swap = () => setTimeout(() => {
          img.src = src;
          img.classList.remove('is-swap');
          const poof = $('.poof', ped);
          if (poof && motion) { poof.classList.remove('is-on'); void poof.offsetWidth; poof.classList.add('is-on'); }
        }, 160 + i * 70);
        if (pre.complete) swap(); else { pre.onload = swap; pre.onerror = swap; }
      });
      Sound.play('hero_ability', 0.4);
      track('hero_skin', { skin });
    };
    options.forEach((btn, i) => {
      btn.addEventListener('click', () => choose(btn));
      btn.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        choose(options[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + options.length) % options.length], true);
      });
    });
    // Tap a hero: windup, then the strike pose with its ability name.
    pedestals.forEach(ped => ped.addEventListener('click', () => {
      if (ped.classList.contains('is-striking') || ped.classList.contains('is-hit')) return;
      ped.classList.add('is-striking');
      buzz(14);
      setTimeout(() => {
        ped.classList.remove('is-striking');
        ped.classList.add('is-hit');
        Sound.play(ped.dataset.hero === 'queen' ? 'arrow_twang' : 'hero_ability', 0.55, true);
        if (motion) {
          const fx = document.createElement('span');
          fx.className = 'burst';
          fx.style.backgroundImage = `url(${art('fx_boom_1')})`;
          ped.appendChild(fx);
          setTimeout(() => fx.remove(), 720);
        }
        setTimeout(() => ped.classList.remove('is-hit'), 1100);
      }, motion ? 260 : 80);
      track('hero_ability', { hero: ped.dataset.hero });
    }));
  })();

  /* Hours: one city in three lights ------------------------------------ */
  (() => {
    const section = $('#hours');
    if (!section) return;
    const range = $('[data-hour-range]', section);
    const buttons = $$('[data-hour]', section).filter(b => b.tagName === 'BUTTON');
    const names = ['Sunlit Meadow', 'Golden Hour', 'Lantern Dusk'];
    let value = 0;
    let touched = false;
    let visible = false;
    let raf = 0;
    let hold = 0;
    const paint = v => {
      value = clamp(v, 0, 2);
      section.style.setProperty('--hour', value.toFixed(3));
      section.classList.toggle('is-night', value > 1.5);
      range.value = String(Math.round(value * 100));
      const near = Math.round(value);
      range.setAttribute('aria-valuetext', names[near]);
      buttons.forEach((b, i) => { const on = i === near; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    };
    const glide = (to, ms, done) => {
      cancelAnimationFrame(raf);
      const from = value;
      if (!motion || ms <= 0) { paint(to); if (done) done(); return; }
      const t0 = performance.now();
      const step = now => {
        const t = clamp((now - t0) / ms);
        paint(from + (to - from) * (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2));
        if (t < 1) raf = requestAnimationFrame(step); else if (done) done();
      };
      raf = requestAnimationFrame(step);
    };
    const stopAuto = () => { touched = true; clearTimeout(hold); hold = 0; cancelAnimationFrame(raf); };
    // Until the visitor takes over, the day plays itself: noon, golden hour, lantern dusk, noon.
    const auto = () => {
      clearTimeout(hold);
      hold = 0;
      if (touched || !visible || !motion || document.hidden) return;
      hold = setTimeout(() => {
        const next = (Math.round(value) + 1) % 3;
        glide(next, next === 0 ? 1600 : 2200, auto);
      }, 1800);
    };
    range.addEventListener('input', () => { stopAuto(); paint(Number(range.value) / 100); });
    range.addEventListener('change', () => track('hour_slide', { hour: names[Math.round(value)] }));
    buttons.forEach((btn, i) => {
      btn.addEventListener('click', () => { stopAuto(); glide(i, 900); Sound.play('ui_click', 0.25); track('hour_pick', { hour: names[i] }); });
      btn.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const j = (i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + 3) % 3;
        stopAuto(); glide(j, 700); buttons[j].focus();
      });
    });
    paint(0);
    if (hasIO) new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) auto(); else { clearTimeout(hold); hold = 0; } }, { threshold: 0.45 }).observe($('.hours-board', section));
    onMotion(auto);
    document.addEventListener('visibilitychange', auto);
  })();

  /* Koi pond: the game's pond, koi and lily art, drawn live ------------ */
  (() => {
    const canvas = $('[data-pond]');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const load = name => new Promise(res => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = art(name); });
    let pond, koiImg, lotus;
    // Water area inside the stone ring, as a fraction of the pond art.
    const W = { cx: 0.497, cy: 0.425, rx: 0.405, ry: 0.305 };
    let cw = 0, ch = 0, dpr = 1;
    const fish = [
      { x: -0.3, y: 0.1, a: 0, v: 0.16, turn: 0, scale: 1, hue: 0 },
      { x: 0.35, y: -0.2, a: 2.4, v: 0.13, turn: 0, scale: 0.82, hue: 1 },
      { x: 0.1, y: 0.45, a: 4.2, v: 0.15, turn: 0, scale: 0.92, hue: 0 }
    ];
    const rings = [];
    let t0 = performance.now();
    let last = t0;
    let raf = 0;
    let visible = false;
    let ready = false;
    let tapped = false;
    const hint = $('[data-pond-hint]');

    const size = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cw = Math.max(1, Math.round(r.width));
      ch = Math.max(1, Math.round(r.width * 322 / 780));
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
    };
    const toPond = (px, py) => ({ x: (px / cw - W.cx) / W.rx, y: (py / ch - W.cy) / W.ry });
    const ellipse = () => { ctx.beginPath(); ctx.ellipse(W.cx * cw, W.cy * ch, W.rx * cw, W.ry * ch, 0, 0, Math.PI * 2); };

    const step = (dt, swim) => {
      if (swim) fish.forEach(f => {
        const r = Math.hypot(f.x, f.y);
        f.turn += rand(-1.6, 1.6) * dt;
        f.turn *= 0.96;
        if (r > 0.62) {
          // Steer back toward the middle of the pond.
          const home = Math.atan2(-f.y, -f.x);
          let d = home - f.a;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          f.a += d * Math.min(1, dt * (r > 0.8 ? 4.5 : 1.6));
        }
        f.a += f.turn * dt;
        f.boost = Math.max(0, (f.boost || 0) - dt * 0.9);
        const v = f.v + f.boost;
        f.x += Math.cos(f.a) * v * dt;
        f.y += Math.sin(f.a) * v * dt;
        const rr = Math.hypot(f.x, f.y);
        if (rr > 0.9) { f.x *= 0.9 / rr; f.y *= 0.9 / rr; }
      });
      for (let i = rings.length - 1; i >= 0; i--) { rings[i].age += dt; if (rings[i].age > 1.6) rings.splice(i, 1); }
    };

    const draw = now => {
      const t = (now - t0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      if (pond) ctx.drawImage(pond, 0, 0, cw, ch);
      ctx.save();
      ellipse();
      ctx.clip();
      // Koi, slightly under the surface.
      const kw = cw * 0.15;
      fish.forEach((f, i) => {
        const px = (W.cx + f.x * W.rx) * cw;
        const py = (W.cy + f.y * W.ry) * ch;
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, W.ry * ch / (W.rx * cw) * 1.55);
        ctx.rotate(f.a + Math.sin(t * (7 + (f.boost || 0) * 20) + i) * 0.1);
        ctx.globalAlpha = 0.9;
        const w = kw * f.scale;
        const h = w * (119 / 224);
        if (koiImg) {
          if (f.hue) ctx.filter = 'saturate(.2) brightness(1.25)';
          ctx.drawImage(koiImg, -w / 2, -h / 2, w, h);
          ctx.filter = 'none';
        }
        ctx.restore();
      });
      // Water tint over the fish, then light on the surface.
      ctx.fillStyle = 'rgba(53, 185, 198, 0.2)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.lineWidth = Math.max(1.5, cw * 0.0026);
      ctx.lineCap = 'round';
      for (let k = 0; k < 5; k++) {
        const bx = (W.cx + Math.sin(t * 0.21 + k * 1.7) * W.rx * 0.6) * cw;
        const by = (W.cy - W.ry * 0.5 + k * W.ry * 0.26) * ch;
        const len = cw * (0.04 + (k % 2) * 0.03);
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.3 + k * 2.1);
        ctx.beginPath();
        ctx.moveTo(bx - len / 2, by);
        ctx.quadraticCurveTo(bx, by - ch * 0.012, bx + len / 2, by);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Ripples: two rings per tap, like the game.
      rings.forEach(r => {
        const age = r.age - r.delay;
        if (age < 0) return;
        const k = age / 1.2;
        if (k > 1) return;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * (1 - k)})`;
        ctx.lineWidth = Math.max(1.5, cw * 0.004) * (1 - k * 0.5);
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, cw * 0.11 * k * r.size, ch * 0.11 * k * r.size * 0.62, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.restore();
      // Lily pads float on top.
      if (lotus) {
        const bob = Math.sin(t * 1.1) * ch * 0.006;
        const lw = cw * 0.16;
        ctx.drawImage(lotus, cw * 0.2, ch * 0.18 + bob, lw, lw * 144 / 224);
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.drawImage(lotus, cw * 0.63, ch * 0.46 - bob, lw * 0.62, lw * 0.62 * 144 / 224);
        ctx.restore();
      }
    };

    const loop = now => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt, motion);
      draw(now);
      if (visible && (motion || rings.length)) raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!raf && ready) { last = performance.now(); raf = requestAnimationFrame(loop); } };

    canvas.addEventListener('pointerdown', e => {
      if (!ready) return;
      const r = canvas.getBoundingClientRect();
      const px = (e.clientX - r.left) * (cw / r.width);
      const py = (e.clientY - r.top) * (ch / r.height);
      const p = toPond(px, py);
      if (Math.hypot(p.x, p.y) > 1.05) return;
      rings.push({ x: px, y: py, age: 0, delay: 0, size: 1 }, { x: px, y: py, age: 0, delay: 0.22, size: 0.7 });
      fish.forEach(f => {
        const dx = f.x - p.x;
        const dy = f.y - p.y;
        if (Math.hypot(dx, dy) < 0.75) { f.a = Math.atan2(dy, dx) + rand(-0.3, 0.3); f.boost = 0.55; }
      });
      Sound.play('drop_thud', 0.3);
      buzz(6);
      if (!tapped) {
        tapped = true;
        track('pond_tap', {});
        if (hint) { hint.classList.add('is-gone'); setTimeout(() => { hint.hidden = true; }, 450); }
      }
      kick();
    });

    Promise.all([load('water_pond'), load('water_koi'), load('water_lotus')]).then(([a, b, c]) => {
      pond = a; koiImg = b; lotus = c;
      ready = true;
      size();
      draw(performance.now());
      kick();
    });
    window.addEventListener('resize', () => { if (ready) { size(); draw(performance.now()); } });
    if (hasIO) new IntersectionObserver(es => { visible = es[0].isIntersecting; kick(); }, { rootMargin: '100px 0px' }).observe(canvas);
    onMotion(kick);
  })();

  /* Hatch a Joe: the game's own name book, traits and odds (17.0) ------ */
  (() => {
    const root = $('[data-hatch]');
    if (!root) return;
    // VillageJoeNames.firstNames / lastNames and VillageJoeTrait, Joe Town 20.0.
    const FIRST = 'Joe Joe Joe Jo Joey Josie Jojo Joanna Pip Clover Nugget Barnaby Hattie Wren Biscuit Marigold Tuck Dot Gus Penny Rosco Fern Otis Mabel Juniper Waffles Pickles Hazel Ike Lottie Mo Nell Ozzie Poppy Quill Ruby Sully Tilly Violet Wally Zeke Ada Bert Cora Dash Edie Flint Ginny Hank Iris Jasper Kit Lulu Milo Nora Olive Percy Queenie Rufus Sage Theo Una Vern Winnie Bea Cosmo Daisy Elmer Frankie Goldie Homer Ivy June Kernel Lark Maple Ned Opal Peaches Rusty Sprout Taffy Button Cricket Dumpling Fig Gravy Honey'.split(' ');
    const LAST = 'Featherstone Pebblecomb Hayloft Brightwing Cornwallow Puddleford Speckle Dustbath Wattle Grainger Henley Coopersmith Bramblewing Fenceperch Tumbleweed Sunbeak Mudpuddle Barleycorn Thistledown Oakroost Gravelfoot Nestwhistle Crumbcatcher Seedwell Roostworth Featherby Eggleston Clucksworth Scratchley Wormsley Haybale Kettleby Ploughman Gristmill Larkspur Mossbottom Puddingfoot Quillfeather Rainbarrel Strawberry Toadstool Upwind Vanefield Windrow Yarrow Applecart Buttercup Cobblestone'.split(' ');
    const TRAITS = [
      ['Brave', '+6% damage in battle.'], ['Hardy', '+8% health in battle.'],
      ['Quick to Mend', 'Back on their feet twice as fast after a fall.'], ['Sharp-Eyed', '+5% fire rate on a defense they keep.'],
      ['Steady', '+4% health and +2% damage.'], ['Lucky', '+2% raid loot when they fight.'],
      ['Loud', '+3% damage, and +3% fire rate as a keeper.'], ['Gentle', 'Their eggs hatch an hour sooner.']
    ];
    const KINDS = $$('[data-hatch-kind-option]', root).map(o => ({ strip: o.dataset.strip, name: o.textContent.trim() }));
    const unit = $('[data-hatch-unit]', root);
    const egg = $('[data-hatch-egg]', root);
    const nameOut = $('[data-hatch-name]', root);
    const kindOut = $('[data-hatch-kind]', root);
    const traitsOut = $('[data-hatch-traits]', root);
    const go = $('[data-hatch-go]', root);
    const pick = list => list[Math.floor(Math.random() * list.length)];
    let busy = false;
    const show = () => {
      const kind = pick(KINDS);
      // As in the game: about two in three Joes have one trait, one in twelve has two.
      const roll = Math.floor(Math.random() * 12);
      const traits = roll >= 8 ? [] : roll === 0 ? [...new Set([pick(TRAITS), pick(TRAITS)])] : [pick(TRAITS)];
      unit.style.setProperty('--strip', `url(/${art(kind.strip)})`);
      nameOut.textContent = `${pick(FIRST)} ${pick(LAST)}`;
      kindOut.textContent = kind.name;
      traitsOut.replaceChildren(...(traits.length ? traits : [['No trait yet', 'Earns a name for itself in the raids.']]).map(([n, s]) => {
        const li = document.createElement('li');
        const b = document.createElement('strong');
        b.textContent = n;
        li.append(b, ` ${s}`);
        if (!traits.length) li.className = 'is-none';
        return li;
      }));
      root.classList.remove('is-hatching');
      root.classList.add('is-born');
    };
    go.addEventListener('click', () => {
      if (busy) return;
      busy = true;
      root.classList.remove('is-born');
      root.classList.add('is-hatching');
      Sound.play('tap_magic', 0.4, true);
      buzz(10);
      setTimeout(() => { show(); Sound.play('chicken_cluck', 0.45, true); busy = false; }, motion ? 820 : 60);
      track('joe_hatch', {});
    });
    egg.addEventListener('click', () => go.click());
  })();

  /* Night watch: visitors prowl until the Alarm Bell rings (17.0) ------- */
  (() => {
    const root = $('[data-night]');
    if (!root) return;
    const bell = $('[data-night-bell]', root);
    const out = $('[data-night-out]', root);
    const visitors = $$('[data-visitor]', root);
    const names = visitors.map(v => v.dataset.visitor);
    let streak = 0;
    let timer = 0;
    bell.addEventListener('click', () => {
      if (root.classList.contains('is-chasing')) return;
      root.classList.add('is-chasing');
      streak += 1;
      const who = pick2(names);
      out.textContent = `Tonight’s prowler was a ${who}. The watch chased it off and paid the bounty${streak > 1 ? `, and the streak is ${streak} nights` : ''}.`;
      Sound.play('war_horn', 0.35, true);
      buzz([10, 40, 10]);
      track('night_bell', {});
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.remove('is-chasing'), motion ? 2600 : 400);
    });
    function pick2(list) { return list[Math.floor(Math.random() * list.length)]; }
  })();

  /* Lucky Meter: ten bulbs, the tenth pull is three of a kind (20.0) --- */
  (() => {
    const root = $('[data-meter]');
    if (!root) return;
    const bulbs = $$('.bulb', root);
    const out = $('[data-meter-out]', root);
    const btn = $('[data-meter-pull]', root);
    // The game's reel strips (LuckyCoopRules.reels), so a demo pull lands as often as a real one.
    const strip = (c) => { const pools = Object.entries(c); const outS = []; const n = pools.reduce((a, [, v]) => a + v, 0); const left = pools.map(([k, v]) => [k, v]); while (outS.length < n) left.forEach(p => { if (p[1] > 0) { outS.push(p[0]); p[1] -= 1; } }); return outS; };
    const REELS = [strip({ corn: 6, coin: 5, egg: 4, clover: 2, gem: 2, rooster: 1 }), strip({ corn: 6, coin: 5, egg: 4, clover: 2, gem: 2, rooster: 1 }), strip({ corn: 5, coin: 5, egg: 4, clover: 2, gem: 2, rooster: 2 })];
    const NAMES = { corn: 'Ears of Corn', coin: 'Gold Coins', egg: 'Golden Eggs', clover: 'Clovers', gem: 'Feather Gems', rooster: 'Golden Roosters' };
    const ONE = { corn: 'Corn', coin: 'Gold Coin', egg: 'Golden Egg', clover: 'Clover', gem: 'Feather Gem', rooster: 'Golden Rooster' };
    let lit = 0;
    const paint = () => bulbs.forEach((b, i) => b.classList.toggle('is-lit', i < lit));
    btn.addEventListener('click', () => {
      let s = REELS.map(r => r[Math.floor(Math.random() * r.length)]);
      let triple = s[0] === s[1] && s[1] === s[2];
      let forced = false;
      if (!triple && lit >= 9) {
        // LuckyCoopRules.guaranteedWeights: which three of a kind a full meter lands on, out of 100.
        let roll = Math.random() * 100;
        const sym = [['corn', 28], ['coin', 26], ['egg', 18], ['clover', 10], ['gem', 12], ['rooster', 6]].find(([, w]) => (roll -= w) < 0)[0];
        s = [sym, sym, sym]; triple = true; forced = true;
      }
      if (triple) {
        lit = 0;
        out.textContent = `Three ${NAMES[s[0]]}!${forced ? ' The Lucky Meter was full, so this pull had to land.' : ''}`;
        root.classList.remove('is-win'); void root.offsetWidth; root.classList.add('is-win');
        Sound.play('star_fanfare', 0.4, true);
      } else {
        lit = Math.min(9, lit + 1);
        const pair = s[0] === s[1] ? s[0] : s[1] === s[2] ? s[1] : s[0] === s[2] ? s[0] : null;
        out.textContent = pair ? `Two ${NAMES[pair]}: a pair pays a smaller prize. ${10 - lit} to go.` : `${ONE[s[0]]}, ${ONE[s[1]]}, ${ONE[s[2]]}: a handful of feed. ${10 - lit} to go.`;
        Sound.play('ui_click', 0.3, true);
      }
      paint();
      buzz(8);
      track('lucky_demo_pull', {});
    });
    paint();
  })();

  /* Trailer ------------------------------------------------------------- */
  (() => {
    const dialog = $('[data-trailer-dialog]');
    const video = $('[data-trailer-video]');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const close = () => { if (dialog.open) dialog.close(); };
    $$('[data-trailer]').forEach(link => link.addEventListener('click', e => {
      e.preventDefault();
      dialog.showModal();
      document.dispatchEvent(new CustomEvent('jt:dialog', { detail: true }));
      if (video) { const p = video.play(); if (p) p.catch(() => {}); }
      track('trailer_open', {});
    }));
    const btn = $('[data-trailer-close]', dialog);
    if (btn) btn.addEventListener('click', close);
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
    dialog.addEventListener('close', () => {
      if (video) video.pause();
      document.dispatchEvent(new CustomEvent('jt:dialog', { detail: false }));
    });
  })();

  /* Swipe rails: dots that follow the swipe and jump on tap ----------- */
  $$('[data-rail]').forEach((rail, n) => {
    const items = Array.from(rail.children);
    if (items.length < 2) return;
    const dots = document.createElement('div');
    dots.className = 'rail-dots';
    dots.hidden = true;
    const label = rail.getAttribute('aria-label') || 'Cards';
    const padOf = () => parseFloat(getComputedStyle(rail).paddingLeft) || 0;
    const buttons = items.map((item, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `${label}: ${i + 1} of ${items.length}`);
      b.addEventListener('click', () => rail.scrollTo({ left: item.offsetLeft - padOf(), behavior: motion ? 'smooth' : 'auto' }));
      dots.appendChild(b);
      return b;
    });
    rail.after(dots);
    let current = -1;
    const mark = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      dots.hidden = max < 4;
      if (dots.hidden) { current = -1; return; }
      // The card nearest the rail's left padding; the last card wins at the very end.
      const pad = padOf();
      let i = items.length - 1;
      if (rail.scrollLeft < max - 4) {
        let best = Infinity;
        items.forEach((item, j) => { const d = Math.abs(item.offsetLeft - pad - rail.scrollLeft); if (d < best) { best = d; i = j; } });
      }
      if (i === current) return;
      if (current >= 0) { Sound.play('ui_click', 0.18); track('rail_swipe', { rail: n, card: i }); }
      current = i;
      buttons.forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    };
    let tick = false;
    rail.addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; mark(); }); } }, { passive: true });
    window.addEventListener('resize', mark);
    mark();
  });

  /* Scroll reveal ------------------------------------------------------- */
  if (hasIO && motion) {
    // Cards inside a phone swipe rail are already in place when they slide in.
    const targets = $$('main section:not(.hero):not(.eras) .section-head, .postcard, .hen, .knock-card, .army, .roster-title, .hours-view, .figurine, .device, .promises li, .mode, .campaign, .update, .faq details, .hero-card, .pond-play, .next .chapter, .stroll > *, .hatch-card, .ui-shot, .titles, .flock-life li, .code li, .crews li, .prowl, .lucky-grid > *');
    const groups = new Map();
    targets.filter(el => !(phone.matches && el.closest('[data-rail]'))).forEach(el => {
      const key = el.parentElement;
      const n = groups.get(key) || 0;
      groups.set(key, n + 1);
      el.style.setProperty('--rd', `${Math.min(n, 6) * 0.07}s`);
      el.setAttribute('data-reveal', '');
    });
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal]').forEach(el => io.observe(el));
  }
})();
