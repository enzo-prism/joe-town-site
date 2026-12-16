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
    const nav = $('#menu');
    $('.menu').onclick = () => nav.showModal();
    nav.onclick = (e) => {
      if (e.target === nav || e.target.closest('a,.close')) nav.close();
    };
    matchMedia('(max-width:1050px)').addEventListener('change', (e) => {
      if (!e.matches) nav.close();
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
