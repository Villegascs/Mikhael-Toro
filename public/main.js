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

  const GENERIC_STORY_TEXT = 'Texto genérico temporal. Aquí irá la historia detrás de este momento, los retos superados en pista y lo que significó esta competencia dentro de mi carrera como rider de Downhill.';

  const storyRail = document.getElementById('storyRail');
  const storyViewport = document.getElementById('storyViewport') || storyRail?.parentElement;
  const storyTitle = document.getElementById('storyTitle') || document.querySelector('.story-title');

  if (storyRail && storyViewport) {
    // Ensure at least 2 items so the peeking card + timeline connector line always appear on the right
    const slides = rawSlides.length >= 2 ? rawSlides : [rawSlides[0], rawSlides[0]];
    storyRail.innerHTML = slides.map((s, idx) => {
      const cleanTitle = (s.right || '').replace(/\n+/g, ' ').trim();
      const backCopy = (s.back && s.back.trim()) ? s.back : GENERIC_STORY_TEXT;
      return `
      <div class="story-item" data-si="${idx}">
        <div class="story-col">
          <div class="story-year">${s.left || ''}</div>
          <div class="story-card" role="button" tabindex="0" aria-label="${cleanTitle || 'Ver historia'}">
            <div class="story-card-inner">
              <div class="story-face story-front">
                <img src="${s.image}" alt="${cleanTitle}" draggable="false">
              </div>
              <div class="story-face story-back">
                <span class="story-back-kicker">${s.left || 'MY STORY'}</span>
                ${cleanTitle ? `<h3 class="story-back-title">${cleanTitle}</h3>` : ''}
                <p class="story-back-text">${backCopy}</p>
                <span class="story-back-hint">Click para volver</span>
              </div>
            </div>
          </div>
          <div class="story-caption">${s.right || ''}</div>
        </div>
        <div class="story-line" aria-hidden="true"></div>
      </div>
    `;
    }).join('');

    let wheelTarget = storyViewport.scrollLeft;
    let wheelRaf = null;

    const syncTitle = () => {
      if (!storyTitle) return;
      storyTitle.classList.toggle('is-hidden', storyViewport.scrollLeft > 15);
    };

    const alignStoryTitle = () => {
      if (!storyTitle) return;
      if (window.innerWidth <= 1024) {
        storyTitle.style.top = '';
        return;
      }
      const line = storyRail.querySelector('.story-line');
      const storySection = storyTitle.closest('.story');
      if (!line || !storySection) return;
      const lineRect = line.getBoundingClientRect();
      const secRect = storySection.getBoundingClientRect();
      if (!lineRect.width && !lineRect.height) return;
      const centerY = (lineRect.top + lineRect.height / 2) - secRect.top;
      storyTitle.style.top = `${centerY}px`;
    };

    syncTitle();
    alignStoryTitle();
    requestAnimationFrame(alignStoryTitle);
    document.fonts?.ready?.then(alignStoryTitle);
    window.addEventListener('resize', alignStoryTitle);

    storyViewport.addEventListener('scroll', () => {
      if (!wheelRaf) wheelTarget = storyViewport.scrollLeft;
      syncTitle();
    }, { passive: true });

    // Smooth horizontal wheel scrolling when carousel is in view
    const animateWheel = () => {
      const current = storyViewport.scrollLeft;
      const diff = wheelTarget - current;
      if (Math.abs(diff) < 0.6) {
        storyViewport.scrollLeft = wheelTarget;
        wheelRaf = null;
        syncTitle();
        return;
      }
      storyViewport.scrollLeft = current + diff * 0.16;
      syncTitle();
      wheelRaf = requestAnimationFrame(animateWheel);
    };

    storyViewport.addEventListener('wheel', e => {
      if (e.ctrlKey) return;
      const maxScroll = storyViewport.scrollWidth - storyViewport.clientWidth;
      if (maxScroll <= 0) return;

      const mult = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      const dx = e.deltaX * mult;
      const dy = e.deltaY * mult;

      // Native trackpad horizontal gesture handles itself smoothly
      if (Math.abs(dx) > Math.abs(dy)) {
        if (wheelRaf) {
          cancelAnimationFrame(wheelRaf);
          wheelRaf = null;
        }
        wheelTarget = storyViewport.scrollLeft;
        return;
      }

      if (dy === 0) return;

      const rect = storyViewport.getBoundingClientRect();
      const fitsInView = rect.height <= window.innerHeight;
      const isFramed = fitsInView
        ? (rect.top >= -40 && rect.bottom <= window.innerHeight + 50)
        : (rect.top <= 60 && rect.bottom >= window.innerHeight - 60);

      if (!isFramed && !e.shiftKey) return;

      const base = wheelRaf ? wheelTarget : storyViewport.scrollLeft;
      const canGoRight = dy > 0 && base < maxScroll - 2;
      const canGoLeft = dy < 0 && base > 2;

      if (!canGoRight && !canGoLeft) return;

      e.preventDefault();
      e.lenisStopPropagation = true;

      wheelTarget = Math.max(0, Math.min(maxScroll, base + dy * 1.15));
      if (!wheelRaf) wheelRaf = requestAnimationFrame(animateWheel);
    }, { passive: false });

    // Mouse click-and-drag horizontal scrolling
    let isPointerDown = false;
    let didDrag = false;
    let startX = 0;
    let startScrollLeft = 0;

    storyViewport.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      isPointerDown = true;
      didDrag = false;
      startX = e.clientX;
      startScrollLeft = storyViewport.scrollLeft;
      if (wheelRaf) {
        cancelAnimationFrame(wheelRaf);
        wheelRaf = null;
      }
    });

    window.addEventListener('pointermove', e => {
      if (!isPointerDown) return;
      const dx = e.clientX - startX;
      if (!didDrag && Math.abs(dx) > 6) {
        didDrag = true;
        storyViewport.classList.add('is-dragging');
      }
      if (didDrag) {
        storyViewport.scrollLeft = startScrollLeft - dx;
        wheelTarget = storyViewport.scrollLeft;
        syncTitle();
      }
    });

    const endDrag = () => {
      if (!isPointerDown) return;
      isPointerDown = false;
      storyViewport.classList.remove('is-dragging');
      if (didDrag) {
        setTimeout(() => { didDrag = false; }, 0);
      }
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // Click (or Enter/Space) on any card to flip and show text
    storyRail.querySelectorAll('.story-card').forEach(card => {
      card.addEventListener('click', e => {
        if (didDrag) {
          e.preventDefault();
          return;
        }
        card.classList.toggle('is-flipped');
      });
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          card.classList.toggle('is-flipped');
        }
      });
    });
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

// ===== Live Instagram Reels Strip (@mikhatoro) =====
(function initInstagramReels() {
  const igTrack = document.getElementById('igTrack');
  if (!igTrack) return;

  const REEL_ICON_SVG = `<span class="ig-reel-badge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" stroke-width="2"/><path d="M3 8.5h18M8.5 3l3 5.5M14.5 3l3 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10.4 11.7v5.2c0 .5.55.8 1 .53l4.3-2.6a.62.62 0 0 0 0-1.06l-4.3-2.6a.65.65 0 0 0-1 .53Z" fill="currentColor"/></svg></span>`;

  const escAttr = s => String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  fetch('/api/instagram')
    .then(r => r.json())
    .then(data => {
      if (!data || !data.connected || !Array.isArray(data.items) || !data.items.length) return;

      // Ensure one half of the marquee is wide enough across ultrawide screens (at least 8 tiles)
      let half = data.items.slice();
      while (half.length < 8) {
        half = half.concat(data.items);
      }

      const renderTile = item => {
        const href = escAttr(item.permalink || 'https://www.instagram.com/mikhatoro/');
        const src = escAttr(item.image);
        const alt = escAttr(item.caption || 'Instagram Reel @mikhatoro');
        return `<a class="ig-tile" href="${href}" target="_blank" rel="noopener"><img src="${src}" alt="${alt}" referrerpolicy="no-referrer" loading="lazy">${item.isReel ? REEL_ICON_SVG : ''}</a>`;
      };

      // Duplicate exact half so translateX(0) -> translateX(-50%) loops seamlessly
      igTrack.innerHTML = [...half, ...half].map(renderTile).join('');
      igTrack.style.animationDuration = `${Math.max(32, Math.round(half.length * 4.8))}s`;
    })
    .catch(() => {});
})();

// ===== Road to Les Gets Video Sound Control =====
(function initRoadVideo() {
  const video = document.getElementById('roadVideo');
  const btn = document.getElementById('roadSoundBtn');
  if (!video) return;

  const syncBtn = () => {
    if (!btn) return;
    btn.classList.toggle('is-hidden', !video.muted && video.volume > 0);
  };

  if (btn) {
    btn.addEventListener('click', () => {
      video.muted = false;
      video.volume = 1;
      video.loop = false;
      video.currentTime = 0;
      video.play().catch(() => {});
      syncBtn();
    });
  }

  video.addEventListener('volumechange', syncBtn);
  syncBtn();

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          if (video.paused && video.muted) video.play().catch(() => {});
        } else if (!video.paused && video.muted) {
          video.pause();
        }
      });
    }, { threshold: 0.25 });
    io.observe(video);
  }
})();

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
      if (card.classList.contains('featured')) {
        card.classList.remove('featured');
      } else {
        selectPlan(card.dataset.tier, false);
      }
    });
  });
})();
