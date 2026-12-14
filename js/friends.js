(() => {
  const $ = (s) => document.querySelector(s);
  const figures = [...document.querySelectorAll('[data-visit]')];
  const moving = () => document.documentElement.classList.contains('moving');
  const gallery = $('.visit-steps'),
    zoom = $('#zoom');
  const buttons = figures.map((fig, i) => {
    const button = document.createElement('button');
    button.innerHTML = '<span>0' + (i + 1) + '</span>' + fig.querySelector('h2').textContent;
    button.onclick = () => show(i);
    gallery.append(button);
    const link = fig.querySelector('a');
    link.onclick = (event) => {
      if (!zoom.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      $('#zoom img').alt = link.querySelector('img').alt;
      $('#zoom img').src = $('#zoom a').href = link.href;
      zoom.showModal();
    };
    return button;
  });
  function show(index) {
    figures.forEach((fig, i) => {
      if (index === i) fig.querySelector('img').loading = 'eager';
      fig.hidden = index !== i;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
    if (moving())
      figures[index].animate([{ opacity: 0.4, translate: '10px 0' }, {}], {
        duration: 300,
        easing: 'ease-out',
      });
  }
  gallery.hidden = false;
  show(0);
  $('#zoom .close').onclick = () => zoom.close();
  zoom.onclick = (e) => {
    if (e.target === zoom) zoom.close();
  };
  // Local postcard renderer. No invite codes, URLs or player data are read.
  const canvas = $('.letter canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const choices = [...document.querySelectorAll('.stationery button')];
  const greeting = $('#greeting'),
    sign = $('#sign'),
    save = $('#save-post'),
    share = $('#share-post'),
    receipt = $('#receipt');
  const canShare = (file) => navigator.share && navigator.canShare?.({ files: [file] });
  let chosen = 0,
    png = null,
    serial = 0;
  function write(line, y, size, max) {
    ctx.font = '700 ' + size + 'px Barlow, sans-serif';
    while (ctx.measureText(line).width > max && size > 30)
      ctx.font = '700 ' + --size + 'px Barlow, sans-serif';
    ctx.fillText(line, 70, y, max);
  }
  let encoding;
  async function render() {
    const version = ++serial;
    const picture = choices[chosen].querySelector('img');
    save.disabled = share.disabled = true;
    png = null;
    receipt.textContent = '';
    try {
      await Promise.all([picture.decode(), document.fonts.ready]);
      if (version !== serial) return;
      ctx.fillStyle = '#fff6df';
      ctx.fillRect(0, 0, 1440, 1200);
      for (let i = -1; i < 26; i++) {
        ctx.fillStyle = i % 2 ? '#df5334' : '#143e67';
        ctx.beginPath();
        ctx.moveTo(64 * i, 0);
        ctx.lineTo(64 * i + 40, 0);
        ctx.lineTo(64 * i + 19, 25);
        ctx.lineTo(64 * i - 21, 25);
        ctx.fill();
      }
      ctx.drawImage(picture, 40, 42, 1360, 907);
      const line = greeting.value.trim() || 'Wish you were here!';
      const by = sign.value.trim() || 'Joe Town';
      ctx.fillStyle = '#10233a';
      write(line, 1065, 96, 1030);
      ctx.fillStyle = '#ab4326';
      write('From ' + by, 1142, 54, 1020);
      ctx.save();
      ctx.translate(1260, 1072);
      ctx.rotate(-0.16);
      ctx.strokeStyle = ctx.fillStyle = '#173b60';
      ctx.lineWidth = 4;
      for (const size of [91, 80]) {
        ctx.beginPath();
        ctx.arc(0, 0, size, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.font = '700 33px Barlow, sans-serif';
      ctx.fillText('JOE TOWN', -1, -9, 141);
      ctx.font = '500 22px Plex, monospace';
      ctx.fillText('AIR MAIL', 0, 30);
      ctx.restore();
      canvas.setAttribute('aria-label', choices[chosen].textContent + ' postcard. ' + line + ' From ' + by);
      canvas.hidden = false;
      $('.starter').hidden = true;
      // Keep the preview live while typing, encode only the latest draft.
      clearTimeout(encoding);
      encoding = setTimeout(() => exportDraft(version), 150);
    } catch {
      if (serial === version) receipt.textContent = 'Couldn’t draw this picture. Choose a scene to retry.';
    }
  }
  async function exportDraft(version) {
    if (version !== serial) return;
    try {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (version !== serial) return;
      if (!blob) throw Error();
      png = new File([blob], 'joe-town-' + ['morning', 'sunset', 'orbital'][chosen] + '.png', {
        type: 'image/png',
      });
      save.disabled = share.disabled = false;
      share.hidden = !canShare(png);
    } catch {
      if (serial === version) receipt.textContent = 'Couldn’t create the picture. Choose a scene to retry.';
    }
  }
  choices.forEach(
    (button, i) =>
      (button.onclick = () => {
        choices.forEach((el, j) => el.setAttribute('aria-pressed', String(i === j)));
        chosen = i;
        render();
        if (moving())
          $('.letter').animate([{ scale: 0.95, rotate: '-3deg' }, {}], { duration: 320, easing: 'ease-out' });
      }),
  );
  greeting.oninput = sign.oninput = render;
  save.onclick = () => {
    if (!png) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(png);
    link.download = png.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    receipt.textContent = 'Postcard ready. Check your downloads.';
  };
  share.onclick = async () => {
    if (!png) return;
    try {
      await navigator.share({ files: [png] });
    } catch (error) {
      if (error.name !== 'AbortError') receipt.textContent = 'Use Save PNG to share the picture manually.';
    }
  };
  $('.write-form').hidden = false;
  render();
})();
