fetch('/api/content').then(r => r.json()).then(d => {
  const g = d.gallery || {};
  const slides = (g.slides && g.slides.length) ? g.slides : [{ image: '/img/about.png', left: g.left || '', right: g.right || '' }];
  gTrack.innerHTML = slides.map(s => `<img src="${s.image}" alt="">`).join('');
  const imgsEl = [...gTrack.children]; let cur = 0;
  const show = i => {
    cur = i;
    imgsEl.forEach((im, k) => im.classList.toggle('on', k === i));
    gLeft.classList.add('out'); gRight.classList.add('out');
    setTimeout(() => {
      gLeft.textContent = slides[i].left || ''; gRight.textContent = slides[i].right || '';
      gLeft.classList.remove('out'); gRight.classList.remove('out');
    }, 450);
  };
  gLeft.textContent = slides[0].left || ''; gRight.textContent = slides[0].right || '';
  imgsEl[0].classList.add('on');
  if (slides.length > 1) setInterval(() => show((cur + 1) % slides.length), 4500);

  const c = d.career || {};
  cTitle.textContent = c.title || '';
  cSub.textContent = c.subtitle || '';
  if (c.image) cImg.src = c.image;

  const logos = d.logos || [];
  let items = logos.length ? logos.map(s => `<img src="${s}" alt="">`) : ['LOGO 1', 'LOGO 2', 'LOGO 3', 'LOGO 4'].map(t => `<span class="ph">${t}</span>`);
  while (items.length < 8) items = items.concat(items);
  logoTrack.innerHTML = [...items, ...items].join('');
});
document.getElementById('donate').addEventListener('click', e => e.preventDefault()); // pendiente de configurar
