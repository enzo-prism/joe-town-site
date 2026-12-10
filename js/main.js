/* Joe Town 11 site — progressive enhancement only.
   Every section is readable without this file. */
(() => {
  'use strict';

  const doc = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Navigation disclosure ------------------------------------------------ */
  const navToggle = document.querySelector('.nav-toggle');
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

  /* Radio groups (lighting and hero skins) --------------------------------- */
  function radioGroup(group, onSelect) {
    const radios = Array.from(group.querySelectorAll('[role="radio"]'));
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

  const lightSwitch = document.querySelector('.light-switch');
  if (lightSwitch) {
    const shots = Array.from(document.querySelectorAll('[data-light-shot]'));
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const themes = { sunlit: '#7cc4ef', golden: '#f39a55', twilight: '#1f2a5c' };
    radioGroup(lightSwitch, radio => {
      const light = radio.dataset.light;
      body.dataset.light = light;
      shots.forEach(shot => {
        const active = shot.dataset.lightShot === light;
        if (active) {
          const img = shot.querySelector('img');
          if (img && img.loading === 'lazy') img.loading = 'eager';
        }
        shot.classList.toggle('is-active', active);
      });
      if (themeColor) themeColor.setAttribute('content', themes[light] || themes.sunlit);
      track('light_switch', { light });
    });
    // Warm the other lighting captures once the page is idle.
    const warm = () => shots.forEach(shot => { const img = shot.querySelector('img'); if (img) img.loading = 'eager'; });
    if ('requestIdleCallback' in window) window.requestIdleCallback(warm, { timeout: 4000 });
    else window.setTimeout(warm, 2500);
  }

  const skinSwitch = document.querySelector('.skin-switch');
  const heroStage = document.querySelector('.hero-stage');
  if (skinSwitch && heroStage) {
    radioGroup(skinSwitch, radio => {
      const skin = radio.dataset.skin;
      heroStage.dataset.skin = skin;
      heroStage.querySelectorAll('[data-skin-img]').forEach(img => {
        const on = img.dataset.skinImg === skin;
        if (on && img.loading === 'lazy') img.loading = 'eager';
        img.classList.toggle('is-active', on);
      });
      track('hero_skin', { skin });
    });
  }

  /* Tabs (Throne Hall growth and campaign stages) ------------------------- */
  document.querySelectorAll('[data-tabs]').forEach(container => {
    const tabs = Array.from(container.querySelectorAll('[role="tab"]'));
    const panelFor = tab => document.getElementById(tab.getAttribute('aria-controls'));
    const select = (tab, focus) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const panel = panelFor(t);
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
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
  });

  /* Upgrade toggles ----------------------------------------------------- */
  document.querySelectorAll('.flip').forEach(button => {
    const base = button.getAttribute('aria-label').split(':')[0];
    button.addEventListener('click', () => {
      const pressed = button.getAttribute('aria-pressed') === 'true';
      button.setAttribute('aria-pressed', String(!pressed));
      button.querySelectorAll('img[loading="lazy"]').forEach(img => { img.loading = 'eager'; });
      track('upgrade_preview', { building: base });
    });
  });

  /* Motion preference ---------------------------------------------------- */
  const motionToggle = document.querySelector('[data-motion-toggle]');
  const motionLabel = motionToggle && motionToggle.querySelector('.motion-label');
  let userPaused = false;
  try { userPaused = window.localStorage.getItem('jt-motion') === 'off'; } catch (_) { /* storage unavailable */ }
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const applyMotion = () => {
    const off = userPaused || reduceMotion.matches || saveData || document.hidden;
    doc.classList.toggle('motion-off', off);
    if (motionToggle) {
      const paused = userPaused || reduceMotion.matches || saveData;
      motionToggle.setAttribute('aria-pressed', String(paused));
      if (motionLabel) motionLabel.textContent = paused ? 'Play motion' : 'Pause motion';
    }
  };
  if (motionToggle) {
    motionToggle.addEventListener('click', () => {
      userPaused = motionToggle.getAttribute('aria-pressed') !== 'true';
      try { window.localStorage.setItem('jt-motion', userPaused ? 'off' : 'on'); } catch (_) { /* ignore */ }
      if (!userPaused && reduceMotion.matches) userPaused = false;
      applyMotion();
    });
  }
  reduceMotion.addEventListener('change', applyMotion);
  document.addEventListener('visibilitychange', applyMotion);
  applyMotion();

  /* Measurement ---------------------------------------------------------- */
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }
  document.querySelectorAll('[data-store-link]').forEach(link => {
    link.addEventListener('click', () => track('app_store_click', { link_url: link.href, placement: link.dataset.storeLink }));
  });
})();
