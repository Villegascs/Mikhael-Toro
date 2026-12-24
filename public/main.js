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

const DEFAULT_PARTNER_LOGOS = [
  '/img/partner-creativos.png',
  '/img/partner-specialized.png',
  '/img/partner-villegas.png',
  '/img/partner-cacao.png',
  '/img/partner-devinci.png'
];

// ===== Load dynamic content (MY STORY timeline, Career Highlights, Partner logos) =====
fetch('/api/content').then(r => r.json()).then(d => {
  // 1. MY STORY horizontal timeline carousel
  const g = d.gallery || {};
  const rawSlides = (g.slides && g.slides.length)
    ? g.slides
    : [{ image: '/img/story-2021.jpg', left: g.left || '2021', right: g.right || 'Nacional\nde Downhill\n(Venezuela)' }];

  const storyRail = document.getElementById('storyRail');
  if (storyRail) {
    // Ensure at least 2 items so the peeking card + timeline connector line always appear on the right
    const slides = rawSlides.length >= 2 ? rawSlides : [rawSlides[0], rawSlides[0]];
    storyRail.innerHTML = slides.map((s, idx) => `
      <div class="story-item" data-si="${idx}">
        <div class="story-col">
          <div class="story-year">${s.left || ''}</div>
          <div class="story-card"><img src="${s.image}" alt="${(s.right || '').replace(/\n/g, ' ')}"></div>
          <div class="story-caption">${s.right || ''}</div>
        </div>
        <div class="story-line" aria-hidden="true"></div>
      </div>
    `).join('');

    let sCur = 0;
    const items = [...storyRail.querySelectorAll('.story-item')];
    const goToStory = i => {
      sCur = (i + slides.length) % slides.length;
      const firstItem = items[0];
      if (!firstItem) return;
      const stepPx = firstItem.getBoundingClientRect().width;
      storyRail.style.transform = `translateX(${-sCur * stepPx}px)`;
    };

    items.forEach((el, idx) => {
      el.querySelector('.story-card')?.addEventListener('click', () => {
        goToStory(idx === sCur ? sCur + 1 : idx);
      });
    });

    window.addEventListener('resize', () => goToStory(sCur));
    if (rawSlides.length > 1) {
      setInterval(() => goToStory(sCur + 1), 5200);
    }
  }

  // 2. Career Highlights carousel
  const c = d.career || {};
  const cTitle = document.getElementById('cTitle');
  const cSub = document.getElementById('cSub');
  const cImg = document.getElementById('cImg');
  const cDots = document.getElementById('cDots');
  const cSlides = (c.slides && c.slides.length)
    ? c.slides
    : [{ image: c.image || '/img/career-main.jpg', title: c.title || 'CAREER\nHIGHLIGHTS', subtitle: c.subtitle || '3× Venezuelan\nNational Champion' }];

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
        cImg.src = item.image || c.image || '/img/career-main.jpg';
        cTitle.textContent = item.title || c.title || 'CAREER\nHIGHLIGHTS';
        cSub.textContent = item.subtitle || c.subtitle || '';
        cImg.style.opacity = '1';
      }, 160);
      if (cDots) [...cDots.children].forEach((dot, k) => dot.classList.toggle('on', k === i));
    };
    cTitle.textContent = cSlides[0].title || c.title || 'CAREER\nHIGHLIGHTS';
    cSub.textContent = cSlides[0].subtitle || c.subtitle || '';
    cImg.src = cSlides[0].image || c.image || '/img/career-main.jpg';
    renderDots();
    if (cSlides.length > 1) setInterval(() => setCareer((cIdx + 1) % cSlides.length), 5400);
  }

  // 3. Partners solid orange marquee logos
  const logoTrack = document.getElementById('logoTrack');
  if (logoTrack) {
    const logos = (d.logos && d.logos.length) ? d.logos : DEFAULT_PARTNER_LOGOS;
    let items = logos.map(s => `<img src="${s}" alt="Partner">`);
    while (items.length < 10) items = items.concat(items);
    logoTrack.innerHTML = [...items, ...items].join('');
  }
}).catch(() => {});

// ===== Interactive Jersey Zones & Color Legend =====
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

  const selectPlan = (key, shouldScroll = true) => {
    const target = document.querySelector(`.plan[data-tier="${key}"]`);
    if (!target) return;
    planCards.forEach(c => c.classList.toggle('featured', c === target));
    if (shouldScroll) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  zones.forEach(z => {
    const key = z.dataset.zone;
    z.addEventListener('pointerenter', () => activate(key));
    z.addEventListener('focus', () => activate(key));
    z.addEventListener('pointerleave', deactivate);
    z.addEventListener('blur', deactivate);
    z.addEventListener('click', () => selectPlan(key, true));
  });

  refs.forEach(r => {
    const key = r.dataset.zoneRef;
    r.addEventListener('pointerenter', () => activate(key));
    r.addEventListener('pointerleave', deactivate);
    r.addEventListener('click', () => selectPlan(key, true));
  });

  planCards.forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.plan-cta')) return;
      selectPlan(card.dataset.tier, false);
    });
  });
})();
