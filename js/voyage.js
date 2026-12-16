// Progressive motion and shared campaign controls. Nothing on these pages needs a server.
(() => {
  const $ = (s) => document.querySelector(s);
  const root = document.documentElement;
  const moving = () => root.classList.contains('moving');
  if ($('.voyage-page')) {
    $('#page-motion').hidden = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let override;
    try {
      override = localStorage.getItem('jt-motion');
    } catch {}
    function sync() {
      root.classList.toggle(
        'moving',
        override ? override === 'on' : !reduced.matches && !navigator.connection?.saveData,
      );
      $('#page-motion').textContent = moving() ? 'Pause motion' : 'Play motion';
    }
    reduced.addEventListener('change', sync);
    $('#page-motion').onclick = () => {
      override = moving() ? 'off' : 'on';
      try {
        localStorage.setItem('jt-motion', override);
      } catch {}
      sync();
    };
    sync();
  }
  // Keep the page shortcuts in reading order, followed by the same four destinations everywhere.
  const menu = $('#menu');
  if (menu) {
    const nav = menu.querySelector('nav');
    const destinations = [...nav.querySelectorAll('a[href$=".html"]')];
    const home = !$('.voyage-page');
    const routes = home
      ? {
          game: 'Gameplay',
          civilization: 'Civilization',
          visits: 'Visits',
          starflight: 'Starflight',
          squad: 'Squad planner',
          guide: 'Field guide',
          flock: 'The Tailor',
          'modes-guide': 'Lantern Roads',
          faq: 'FAQ',
          versions: 'Versions',
        }
      : {
          scout: 'Scout a fort',
          raid: 'Fox King',
          wars: 'Flock Wars',
          directory: 'Find a fort',
          dock: 'Village dock',
          winter: 'Winter village',
          land: 'Land planner',
          coop: 'Lucky Coop',
          'post-office': 'Postcard maker',
          invite: 'Invitations',
          stages: 'Find a stage',
        };
    const links = [];
    for (const [id, title] of Object.entries({ main: home ? 'Home' : 'Page top', ...routes })) {
      if (!document.getElementById(id)) continue;
      const link = document.createElement('a');
      link.href = '#' + id;
      link.textContent = title;
      links.push(link);
    }
    const heading = document.createElement('small');
    heading.textContent = 'Explore more';
    if (!home) {
      const start = document.createElement('a');
      start.href = '/';
      start.textContent = 'Home';
      links.push(heading, start, ...nav.querySelectorAll('a[href^="/#"]'));
    } else {
      const playground = document.createElement('a');
      playground.href = 'playground.html';
      playground.textContent = 'Playground';
      links.push(playground, heading);
    }
    destinations.forEach((link) => link.classList.add('destination'));
    nav.replaceChildren(...links, ...destinations);
    const motion = $('#page-motion') || $('#motion');
    const settings = $('.settings') || document.createElement('div');
    settings.className = 'settings';
    menu.append(settings);
    const narrow = matchMedia('(max-width:1050px)');
    function layout() {
      (narrow.matches ? settings : $('footer .wrap')).append(motion);
      if (!narrow.matches) menu.close();
    }
    layout();
    narrow.addEventListener('change', layout);
    $('.menu').onclick = () => {
      menu.showModal();
      menu.scrollTop = 0;
    };
    menu.onclick = (e) => {
      if (e.target.closest('a,.close')) menu.close();
    };
  }
  // A click on the padding also targets the dialog. Only dismiss outside its bounds.
  for (const dialog of document.querySelectorAll('dialog:not(#arcade)')) {
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
        dialog.close();
    });
  }
  const finder = $('.finder');
  if (finder) {
    const search = finder.querySelector('input');
    const results = finder.nextElementSibling;
    search.enterKeyHint = 'search';
    search.addEventListener('focus', () => {
      if (matchMedia('(pointer:coarse) and (max-width:700px)').matches) {
        finder.scrollIntoView({ behavior: 'instant' });
      }
    });
    // Return to the start of the matches when filtering halfway down a long directory.
    function showMatches() {
      if (
        getComputedStyle(finder).position === 'sticky' &&
        results.getBoundingClientRect().top < finder.getBoundingClientRect().bottom
      ) {
        results.scrollIntoView({ behavior: 'instant' });
      }
    }
    finder.addEventListener('input', showMatches);
    search.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      const matches = results.querySelectorAll('li:not([hidden]) a');
      if (matches.length === 1) matches[0].click();
      else {
        search.blur();
        showMatches();
      }
    });
  }
  if ($('.deck')) {
    const deck = $('.deck'),
      cards = [...deck.children],
      arrows = document.querySelectorAll('.mail-index button');
    let index = 0;
    function display(step) {
      index = (index + step + 3) % 3;
      cards.forEach((c, i) => {
        c.dataset.position = (i - index + 3) % 3;
        c.setAttribute('aria-hidden', String(i !== index));
      });
      $('.mail-index span').textContent = '0' + (index + 1) + ' / ' + ['Morning', 'Sunset', 'Orbital'][index];
      if (moving() && step)
        cards[index].animate([{ opacity: 0.5, transform: 'translateX(18%) rotate(13deg)' }, {}], {
          duration: 420,
          easing: 'cubic-bezier(.15,.75,.15,1)',
        });
    }
    arrows[0].onclick = () => display(-1);
    arrows[1].onclick = deck.onclick = () => display(1);
    $('.mail-index').hidden = false;
    deck.disabled = false;
    display(0);
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          target.classList.toggle('in-sight', isIntersecting);
          if (!isIntersecting || target.dataset.shown) continue;
          target.dataset.shown = 'true';
          if (!moving()) continue;
          target
            .querySelectorAll('h2, .flight-line path, .mailbag, .recruits article, .route-art')
            .forEach((item, i) => {
              if (item.localName === 'path') {
                const length = item.getTotalLength();
                item.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], {
                  duration: 3000,
                  easing: 'ease-out',
                });
              } else
                item.animate(
                  [
                    { opacity: 0.45, translate: '0 20px' },
                    { opacity: 1, translate: '0 0' },
                  ],
                  { delay: i * 60, duration: 550, easing: 'cubic-bezier(.2,.65,.1,1)' },
                );
            });
        }
      },
      { rootMargin: '0px 0px 20px' },
    );
    document.querySelectorAll('main>section,main>.discover').forEach((el) => observer.observe(el));
  }
  const line = document.createElement('div');
  line.className = 'travel-progress';
  $('.mast').append(line);
  let frame;
  function progress() {
    frame = 0;
    line.style.transform =
      'scaleX(' + Math.min(1, scrollY / Math.max(1, root.scrollHeight - innerHeight)) + ')';
  }
  function queue() {
    frame ||= requestAnimationFrame(progress);
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  progress();
})();
