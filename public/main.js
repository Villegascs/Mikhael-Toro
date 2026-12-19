const ZONES = {
  title: {
    tier: 'TITLE PARTNER',
    price: '$5,000',
    desc: 'Jersey chest, helmet sides + bike down tube · 1 spot only.'
  },
  gold: {
    tier: 'GOLD',
    price: '$2,500',
    desc: 'Jersey sleeves + fork · 2 spots available.'
  },
  silver: {
    tier: 'SILVER',
    price: '$1,000',
    desc: 'Upper back jersey + pants thigh · 5 spots available.'
  },
  supporter: {
    tier: 'SUPPORTER',
    price: '$500',
    desc: 'Lower jersey hem + bike stickers · Open spots.'
  }
};

// ===== Load dynamic content (gallery, career, partner logos) =====
fetch('/api/content').then(r => r.json()).then(d => {
  // Gallery carousel
  const g = d.gallery || {};
  const slides = (g.slides && g.slides.length)
    ? g.slides
    : [{ image: '/img/gallery-2021.jpg', left: g.left || '2021', right: g.right || 'Nacional\nde Downhill\n(Venezuela)' }];

  const gTrack = document.getElementById('gTrack');
  const gLeft = document.getElementById('gLeft');
  const gRight = document.getElementById('gRight');
  if (gTrack && gLeft && gRight) {
    gTrack.innerHTML = slides.map(s => `<img src="${s.image}" alt="">`).join('');
    const imgsEl = [...gTrack.children];
    let cur = 0;
    const show = i => {
      cur = i;
      imgsEl.forEach((im, k) => im.classList.toggle('on', k === i));
      gLeft.classList.add('out');
      gRight.classList.add('out');
      setTimeout(() => {
        gLeft.textContent = slides[i].left || '';
        gRight.textContent = slides[i].right || '';
        gLeft.classList.remove('out');
        gRight.classList.remove('out');
      }, 420);
    };
    gLeft.textContent = slides[0].left || '';
    gRight.textContent = slides[0].right || '';
    if (imgsEl[0]) imgsEl[0].classList.add('on');
    if (slides.length > 1) setInterval(() => show((cur + 1) % slides.length), 4600);
  }

  // Career highlights carousel
  const c = d.career || {};
  const cTitle = document.getElementById('cTitle');
  const cSub = document.getElementById('cSub');
  const cImg = document.getElementById('cImg');
  const cDots = document.getElementById('cDots');
  const cSlides = (c.slides && c.slides.length)
    ? c.slides
    : [{ image: c.image || '/img/action-2.jpg', title: c.title || 'CAREER\nHIGHLIGHTS', subtitle: c.subtitle || '3× Venezuelan National Champion' }];

  if (cTitle && cSub && cImg) {
    let cIdx = 0;
    const renderDots = () => {
      if (!cDots) return;
      cDots.innerHTML = cSlides.map((_, i) => `<i class="${i === cIdx ? 'on' : ''}" data-ci="${i}"></i>`).join('');
      cDots.querySelectorAll('i').forEach(dot => {
        dot.addEventListener('click', () => setCareer(Number(dot.dataset.ci)));
      });
    };
    const setCareer = i => {
      cIdx = i;
      const item = cSlides[i];
      cImg.style.opacity = '0.2';
      setTimeout(() => {
        cImg.src = item.image || c.image || '/img/action-2.jpg';
        cTitle.textContent = item.title || c.title || 'CAREER\nHIGHLIGHTS';
        cSub.textContent = item.subtitle || c.subtitle || '';
        cImg.style.opacity = '1';
      }, 160);
      if (cDots) [...cDots.children].forEach((dot, k) => dot.classList.toggle('on', k === i));
    };
    cTitle.textContent = cSlides[0].title || c.title || 'CAREER\nHIGHLIGHTS';
    cSub.textContent = cSlides[0].subtitle || c.subtitle || '';
    cImg.src = cSlides[0].image || c.image || '/img/action-2.jpg';
    renderDots();
    if (cSlides.length > 1) setInterval(() => setCareer((cIdx + 1) % cSlides.length), 5200);
  }

  // Partners orange marquee logos
  const logoTrack = document.getElementById('logoTrack');
  if (logoTrack) {
    const logos = d.logos || [];
    let items = logos.length
      ? logos.map(s => `<img src="${s}" alt="Partner">`)
      : [
          '<span class="ph">NATIVOS</span>',
          '<span class="ph">BRUTUS</span>',
          '<span class="ph italic">SPECIALIZED</span>',
          '<span class="ph">ULTRABIKE</span>'
        ];
    while (items.length < 8) items = items.concat(items);
    logoTrack.innerHTML = [...items, ...items].join('');
  }
}).catch(() => {});

// ===== Interactive Jersey Zones =====
(function initJerseyZones() {
  const zones = document.querySelectorAll('[data-zone]');
  const refs = document.querySelectorAll('[data-zone-ref]');
  const tooltip = document.getElementById('zoneTooltip');
  const ztTier = document.getElementById('ztTier');
  const ztPrice = document.getElementById('ztPrice');
  const ztDesc = document.getElementById('ztDesc');
  const planCards = document.querySelectorAll('.plan[data-tier]');
  if (!zones.length || !tooltip) return;

  const activate = key => {
    const info = ZONES[key];
    if (!info) return;
    zones.forEach(z => z.classList.toggle('is-hot', z.dataset.zone === key));
    ztTier.textContent = info.tier;
    ztPrice.textContent = info.price;
    ztDesc.textContent = info.desc;
    tooltip.hidden = false;
  };

  const deactivate = () => {
    zones.forEach(z => z.classList.remove('is-hot'));
    tooltip.hidden = true;
  };

  const jumpToPlan = key => {
    const target = document.querySelector(`.plan[data-tier="${key}"]`);
    if (!target) return;
    planCards.forEach(c => c.classList.remove('active'));
    target.classList.add('active');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => target.classList.remove('active'), 2600);
  };

  zones.forEach(z => {
    const key = z.dataset.zone;
    z.addEventListener('pointerenter', () => activate(key));
    z.addEventListener('focus', () => activate(key));
    z.addEventListener('pointerleave', deactivate);
    z.addEventListener('blur', deactivate);
    z.addEventListener('click', () => jumpToPlan(key));
  });

  refs.forEach(r => {
    const key = r.dataset.zoneRef;
    r.addEventListener('pointerenter', () => activate(key));
    r.addEventListener('pointerleave', deactivate);
    r.addEventListener('click', () => jumpToPlan(key));
  });
})();
